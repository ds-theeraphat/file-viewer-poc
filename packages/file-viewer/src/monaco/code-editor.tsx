"use client";

import { useEffect, useRef, useState } from "react";
import type * as Monaco from "monaco-editor";

import { Skeleton } from "@workspace/ui/components/skeleton";

import { loadMonaco, type MonacoApi } from "./load-monaco";

export type CodeEditorProps = {
  /** Model URI. Each path keeps its own model (and undo history) while the page lives. */
  path: string;
  value: string;
  language: string;
  theme: string;
  readOnly?: boolean;
  wordWrap?: boolean;
  onChange?: (value: string) => void;
  onMount?: (editor: Monaco.editor.IStandaloneCodeEditor, monaco: MonacoApi) => void;
};

const BASE_OPTIONS: Monaco.editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  scrollBeyondLastLine: false,
  minimap: { enabled: true, renderCharacters: false, showSlider: "mouseover" },
  folding: true,
  bracketPairColorization: { enabled: true },
  renderWhitespace: "selection",
  wrappingIndent: "same",
  fontSize: 13,
  smoothScrolling: true,
};

/** Replace a model's text as one undoable edit; works when the editor is read-only too. */
function setModelValue(model: Monaco.editor.ITextModel, value: string) {
  if (model.getValue() === value) return;
  model.pushEditOperations([], [{ range: model.getFullModelRange(), text: value }], () => null);
}

/** Thin React wrapper around Microsoft's `monaco-editor` (no third-party React binding). */
export function CodeEditor({
  path,
  value,
  language,
  theme,
  readOnly = true,
  wordWrap = false,
  onChange,
  onMount,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Monaco.editor.IStandaloneCodeEditor | null>(null);
  const [monaco, setMonaco] = useState<MonacoApi | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Latest callbacks, without recreating the editor.
  const onChangeRef = useRef(onChange);
  const onMountRef = useRef(onMount);
  useEffect(() => {
    onChangeRef.current = onChange;
    onMountRef.current = onMount;
  });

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

  // Create the editor once Monaco is loaded; the effects below keep it in sync with the props.
  useEffect(() => {
    if (!monaco || !hostRef.current) return;
    const editor = monaco.editor.create(hostRef.current, { ...BASE_OPTIONS, model: null, theme });
    editorRef.current = editor;
    const sub = editor.onDidChangeModelContent(() => onChangeRef.current?.(editor.getValue()));
    onMountRef.current?.(editor, monaco);
    setReady(true);
    return () => {
      sub.dispose();
      editor.dispose();
      editorRef.current = null;
      setReady(false);
    };
  }, [monaco]);

  // Switch model when the path changes, reusing the model already open for that path.
  useEffect(() => {
    const editor = editorRef.current;
    if (!monaco || !editor) return;
    const uri = monaco.Uri.parse(path);
    let model = monaco.editor.getModel(uri);
    if (model) {
      setModelValue(model, value);
      monaco.editor.setModelLanguage(model, language);
    } else {
      model = monaco.editor.createModel(value, language, uri);
    }
    editor.setModel(model);
  }, [monaco, ready, path]);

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
    editorRef.current?.updateOptions({ readOnly, wordWrap: wordWrap ? "on" : "off" });
  }, [ready, readOnly, wordWrap]);

  return (
    <div className="relative h-full min-h-0 w-full">
      <div ref={hostRef} className="absolute inset-0" />
      {!monaco &&
        (error ? (
          <p className="text-destructive p-4 text-xs">Could not load the editor: {error}</p>
        ) : (
          <Skeleton className="absolute inset-0 rounded-none" />
        ))}
    </div>
  );
}
