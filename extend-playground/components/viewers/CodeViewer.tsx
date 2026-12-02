"use client";

import { useRef, useState } from "react";
import type { editor } from "monaco-editor";
import { FoldVertical, GitCompare, Minimize2, RotateCcw, Search, UnfoldVertical, Wand2 } from "lucide-react";
import { CodeEditor, DiffViewer } from "@/components/MonacoEditor";
import { LANGUAGES, formatContent, minifyContent } from "@/lib/file-utils";
import type { FileEntry } from "@/lib/file-types";

type Props = {
  entry: FileEntry;
  theme: string;
  onUpdate: (patch: Partial<FileEntry>) => void;
};

/** Monaco editor with format / minify / find / fold / diff for any text file. */
export default function CodeViewer({ entry, theme, onUpdate }: Props) {
  const [wordWrap, setWordWrap] = useState(false);
  const [minimap, setMinimap] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [diff, setDiff] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);

  const text = entry.text ?? "";
  const original = entry.originalText ?? "";
  const dirty = text !== original;
  const lineCount = text.split("\n").length;

  const flash = (msg: string, error = false) => {
    setMessage({ text: msg, error });
    window.setTimeout(() => setMessage(null), 3500);
  };

  const runAction = (actionId: string) => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.focus();
    void ed.getAction(actionId)?.run();
  };

  const transform = (fn: typeof formatContent, label: string) => {
    try {
      const result = fn(text, entry.language);
      if (result === null) {
        if (label === "Formatted") runAction("editor.action.formatDocument");
        else flash(`${label} is not supported for ${entry.language}`, true);
        return;
      }
      // Push through the editor so the change is undoable with Ctrl+Z.
      const ed = editorRef.current;
      const model = ed?.getModel();
      if (ed && model && !readOnly) {
        ed.pushUndoStop();
        ed.executeEdits("viewer", [{ range: model.getFullModelRange(), text: result }]);
        ed.pushUndoStop();
      } else {
        onUpdate({ text: result });
      }
      flash(label);
    } catch (err) {
      flash(`${label} failed: ${(err as Error).message}`, true);
    }
  };

  const onMount = (ed: editor.IStandaloneCodeEditor) => {
    editorRef.current = ed;
    ed.onDidChangeCursorPosition((e) => setCursor({ line: e.position.lineNumber, col: e.position.column }));
  };

  const options: editor.IStandaloneEditorConstructionOptions = {
    readOnly,
    wordWrap: wordWrap ? "on" : "off",
    minimap: {
      enabled: minimap,
      // Same defaults as VS Code: click a spot to jump there, drag the slider to scroll.
      size: "proportional",
      scale: 1,
      showSlider: "mouseover",
      renderCharacters: true,
      maxColumn: 120,
      autohide: "none",
      showMarkSectionHeaders: true,
      showRegionSectionHeaders: true,
    },
    fontSize,
    automaticLayout: true,
    // VS Code default: lets short files scroll, so the minimap slider/click still works.
    scrollBeyondLastLine: true,
    renderWhitespace: "selection",
    folding: true,
    bracketPairColorization: { enabled: true },
    smoothScrolling: true,
  };

  return (
    <div className="viewer">
      <div className="subbar">
        <select value={entry.language} onChange={(e) => onUpdate({ language: e.target.value })} title="Language">
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
        <button onClick={() => transform(formatContent, "Formatted")} disabled={diff} title="Format document">
          <Wand2 size={15} /> Format
        </button>
        <button onClick={() => transform(minifyContent, "Minified")} disabled={diff} title="Minify">
          <Minimize2 size={15} />
        </button>
        <button onClick={() => runAction("actions.find")} disabled={diff} title="Find (Ctrl+F)">
          <Search size={15} />
        </button>
        <button onClick={() => runAction("editor.foldAll")} disabled={diff} title="Fold all">
          <FoldVertical size={15} />
        </button>
        <button onClick={() => runAction("editor.unfoldAll")} disabled={diff} title="Unfold all">
          <UnfoldVertical size={15} />
        </button>
        <span className="divider" />
        <button className={diff ? "on" : ""} onClick={() => setDiff((d) => !d)} title="Compare with original">
          <GitCompare size={15} /> Diff
        </button>
        <button onClick={() => onUpdate({ text: original })} disabled={!dirty} title="Reset to original">
          <RotateCcw size={15} />
        </button>
        <span className="spacer" />
        <label>
          <input type="checkbox" checked={readOnly} onChange={(e) => setReadOnly(e.target.checked)} /> Read-only
        </label>
        <label>
          <input type="checkbox" checked={wordWrap} onChange={(e) => setWordWrap(e.target.checked)} /> Wrap
        </label>
        <label>
          <input type="checkbox" checked={minimap} onChange={(e) => setMinimap(e.target.checked)} /> Minimap
        </label>
        <select value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} title="Font size">
          {[12, 13, 14, 16, 18, 20].map((s) => (
            <option key={s} value={s}>
              {s}px
            </option>
          ))}
        </select>
      </div>

      <div className="viewer-stage">
        {diff ? (
          <DiffViewer
            key={`diff-${entry.id}`}
            original={original}
            modified={text}
            language={entry.language}
            theme={theme}
            options={{ ...options, readOnly: true, originalEditable: false, renderSideBySide: true }}
            loading={<div className="empty">Loading Monaco…</div>}
          />
        ) : (
          <CodeEditor
            path={`file:///${entry.id}/${encodeURIComponent(entry.name)}`}
            value={text}
            language={entry.language}
            theme={theme}
            onMount={onMount}
            onChange={(v) => onUpdate({ text: v })}
            options={options}
            loading={<div className="empty">Loading Monaco…</div>}
          />
        )}
      </div>

      <footer className="status">
        <span>{entry.language}</span>
        <span>{lineCount.toLocaleString()} lines</span>
        {!diff && (
          <span>
            Ln {cursor.line}, Col {cursor.col}
          </span>
        )}
        {readOnly && <span>read-only</span>}
        {dirty && <span>modified</span>}
        {message && <span className={`msg ${message.error ? "error" : ""}`}>{message.text}</span>}
      </footer>
    </div>
  );
}
