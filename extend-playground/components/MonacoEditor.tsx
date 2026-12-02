"use client";

/**
 * Thin React wrappers around Microsoft's `monaco-editor` package (no third-party React binding).
 * Monaco touches `window`, so it is imported lazily on the client only.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type * as Monaco from "monaco-editor";
import { registerThemes } from "@/lib/monaco-themes";
import { installMonacoWorkers } from "@/lib/monaco-workers";

export type MonacoApi = typeof Monaco;

let monacoPromise: Promise<MonacoApi> | null = null;

/** Load monaco-editor once and register the custom languages and themes used by the viewer. */
export function loadMonaco(): Promise<MonacoApi> {
  installMonacoWorkers();
  monacoPromise ??= import("monaco-editor").then((monaco) => {
    registerEdifact(monaco);
    registerThemes(monaco);
    return monaco;
  });
  return monacoPromise;
}

/** Register a small EDIFACT / X12 tokenizer so EDI messages get highlighting. */
function registerEdifact(monaco: MonacoApi) {
  if (monaco.languages.getLanguages().some((l) => l.id === "edifact")) return;
  monaco.languages.register({ id: "edifact" });
  monaco.languages.setMonarchTokensProvider("edifact", {
    tokenizer: {
      // "root" = expecting a segment tag; "segment" = inside a segment until its terminator.
      root: [
        [/\s+/, ""],
        [/UNA.{6}/, "keyword.control"],
        [/(UN[A-Z]|ISA|GS|GE|ST|SE|IEA)(?=[+*])/, { token: "keyword.control", next: "@segment" }],
        [/[A-Z][A-Z0-9]{1,2}(?=[+*])/, { token: "keyword", next: "@segment" }],
        [/./, { token: "string", next: "@segment" }],
      ],
      segment: [
        [/\?./, "string.escape"],
        [/['~]/, { token: "delimiter.bracket", next: "@pop" }],
        [/[+*]/, "delimiter"],
        [/[:>]/, "operators"],
        [/\d+(\.\d+)?(?=[+:'*~>]|$)/, "number"],
        [/[^+:'?*~>]+/, "string"],
      ],
    },
  });
}

/** Replace a model's text as one undoable edit (works even when the editor is read-only). */
function setModelValue(model: Monaco.editor.ITextModel, value: string) {
  if (model.getValue() === value) return;
  model.pushEditOperations([], [{ range: model.getFullModelRange(), text: value }], () => null);
}

const hostStyle: CSSProperties = { position: "absolute", inset: 0 };

function useMonaco() {
  const [monaco, setMonaco] = useState<MonacoApi | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadMonaco().then(
      (m) => alive && setMonaco(m),
      (err: Error) => alive && setError(err.message),
    );
    return () => {
      alive = false;
    };
  }, []);
  return { monaco, error };
}

type CodeEditorProps = {
  /** Model URI; each path keeps its own model (and undo history). */
  path: string;
  value: string;
  language: string;
  theme: string;
  options?: Monaco.editor.IStandaloneEditorConstructionOptions;
  onMount?: (editor: Monaco.editor.IStandaloneCodeEditor, monaco: MonacoApi) => void;
  onChange?: (value: string) => void;
  loading?: ReactNode;
};

export function CodeEditor({ path, value, language, theme, options, onMount, onChange, loading }: CodeEditorProps) {
  const { monaco, error } = useMonaco();
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const [ready, setReady] = useState(false);

  // Keep latest callbacks without recreating the editor.
  const onChangeRef = useRef(onChange);
  const onMountRef = useRef(onMount);
  useEffect(() => {
    onChangeRef.current = onChange;
    onMountRef.current = onMount;
  });

  // Create / dispose the editor instance.
  useEffect(() => {
    if (!monaco || !hostRef.current) return;
    const ed = monaco.editor.create(hostRef.current, { ...options, model: null, theme });
    editorRef.current = ed;
    const sub = ed.onDidChangeModelContent(() => onChangeRef.current?.(ed.getValue()));
    onMountRef.current?.(ed, monaco);
    setReady(true);
    return () => {
      sub.dispose();
      ed.dispose();
      editorRef.current = null;
      setReady(false);
    };
    // Only recreate when Monaco loads; options/theme are applied by the effects below.
  }, [monaco]);

  // Switch model when the path changes (reusing an existing model for that path).
  useEffect(() => {
    const ed = editorRef.current;
    if (!monaco || !ed) return;
    const uri = monaco.Uri.parse(path);
    let model = monaco.editor.getModel(uri);
    if (model) {
      setModelValue(model, value);
      monaco.editor.setModelLanguage(model, language);
    } else {
      model = monaco.editor.createModel(value, language, uri);
    }
    ed.setModel(model);
    // Only re-run on path change; value/language are synced by separate effects.
  }, [monaco, ready, path]);

  // Sync external value changes (e.g. reset, transforms applied outside the editor).
  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (model) setModelValue(model, value);
  }, [ready, value]);

  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (monaco && model) monaco.editor.setModelLanguage(model, language);
  }, [monaco, ready, language]);

  useEffect(() => {
    monaco?.editor.setTheme(theme);
  }, [monaco, theme]);

  useEffect(() => {
    if (options) editorRef.current?.updateOptions(options);
  }, [ready, options]);

  return (
    <>
      <div ref={hostRef} style={hostStyle} />
      {!monaco && (error ? <div className="empty">Failed to load Monaco: {error}</div> : loading)}
    </>
  );
}

type DiffViewerProps = {
  original: string;
  modified: string;
  language: string;
  theme: string;
  options?: Monaco.editor.IStandaloneDiffEditorConstructionOptions;
  loading?: ReactNode;
};

export function DiffViewer({ original, modified, language, theme, options, loading }: DiffViewerProps) {
  const { monaco, error } = useMonaco();
  const hostRef = useRef<HTMLDivElement>(null);
  const diffRef = useRef<Monaco.editor.IStandaloneDiffEditor | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!monaco || !hostRef.current) return;
    const ed = monaco.editor.createDiffEditor(hostRef.current, { ...options, theme });
    const originalModel = monaco.editor.createModel(original, language);
    const modifiedModel = monaco.editor.createModel(modified, language);
    ed.setModel({ original: originalModel, modified: modifiedModel });
    diffRef.current = ed;
    setReady(true);
    return () => {
      ed.dispose();
      originalModel.dispose();
      modifiedModel.dispose();
      diffRef.current = null;
      setReady(false);
    };
    // Only recreate when Monaco loads; props are synced by the effects below.
  }, [monaco]);

  useEffect(() => {
    const model = diffRef.current?.getModel();
    if (!model) return;
    setModelValue(model.original, original);
    setModelValue(model.modified, modified);
  }, [ready, original, modified]);

  useEffect(() => {
    const model = diffRef.current?.getModel();
    if (!monaco || !model) return;
    monaco.editor.setModelLanguage(model.original, language);
    monaco.editor.setModelLanguage(model.modified, language);
  }, [monaco, ready, language]);

  useEffect(() => {
    monaco?.editor.setTheme(theme);
  }, [monaco, theme]);

  useEffect(() => {
    if (options) diffRef.current?.updateOptions(options);
  }, [ready, options]);

  return (
    <>
      <div ref={hostRef} style={hostStyle} />
      {!monaco && (error ? <div className="empty">Failed to load Monaco: {error}</div> : loading)}
    </>
  );
}
