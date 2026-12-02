"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import type { editor } from "monaco-editor";
import { CodeEditor, DiffViewer } from "@/components/MonacoEditor";
import {
  Download,
  FileCode2,
  FoldVertical,
  GitCompare,
  Minimize2,
  RotateCcw,
  Search,
  UnfoldVertical,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import {
  LANGUAGES,
  formatBytes,
  formatContent,
  makeFile,
  minifyContent,
  readFile,
  type ViewerFile,
} from "@/lib/file-utils";
import { SAMPLES } from "@/lib/samples";
import { THEMES } from "@/lib/monaco-themes";

export default function FileViewer() {
  const [files, setFiles] = useState<ViewerFile[]>(() => SAMPLES.map((s) => makeFile(s.name, s.content)));
  const [activeId, setActiveId] = useState<string | null>(() => files[0]?.id ?? null);
  const [theme, setTheme] = useState("vs-dark");
  const [wordWrap, setWordWrap] = useState(false);
  const [minimap, setMinimap] = useState(true);
  const [readOnly, setReadOnly] = useState(false);
  const [diff, setDiff] = useState(false);
  const [fontSize, setFontSize] = useState(14);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const active = files.find((f) => f.id === activeId) ?? null;
  const isReadOnly = readOnly || !!active?.readOnly;
  const dark = THEMES.find((t) => t.id === theme)?.dark ?? true;
  const lineCount = active ? active.content.split("\n").length : 0;
  const dirty = !!active && active.content !== active.original;

  const flash = (text: string, error = false) => {
    setMessage({ text, error });
    window.setTimeout(() => setMessage(null), 3500);
  };

  const updateActive = (patch: Partial<ViewerFile>) =>
    setFiles((prev) => prev.map((f) => (f.id === activeId ? { ...f, ...patch } : f)));

  const addFiles = async (list: FileList | File[]) => {
    try {
      const loaded = (await Promise.all(Array.from(list).map(readFile))).flat();
      if (!loaded.length) return;
      setFiles((prev) => [...prev, ...loaded]);
      setActiveId(loaded[0]!.id);
      setDiff(false);
      flash(`Opened ${loaded.length} file(s)`);
    } catch (err) {
      flash(`Could not open file: ${(err as Error).message}`, true);
    }
  };

  const closeFile = (id: string) => {
    const idx = files.findIndex((f) => f.id === id);
    const next = files.filter((f) => f.id !== id);
    setFiles(next);
    if (id === activeId) setActiveId(next[Math.min(idx, next.length - 1)]?.id ?? null);
  };

  const runAction = (actionId: string) => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.focus();
    void ed.getAction(actionId)?.run();
  };

  const transform = (fn: typeof formatContent, label: string) => {
    if (!active) return;
    try {
      const result = fn(active.content, active.language);
      if (result === null) {
        if (label === "Formatted") runAction("editor.action.formatDocument");
        else flash(`${label} is not supported for ${active.language}`, true);
        return;
      }
      // Push through the editor so the change is undoable with Ctrl+Z.
      const ed = editorRef.current;
      const model = ed?.getModel();
      if (ed && model && !isReadOnly) {
        ed.pushUndoStop();
        ed.executeEdits("viewer", [{ range: model.getFullModelRange(), text: result }]);
        ed.pushUndoStop();
      } else {
        updateActive({ content: result });
      }
      flash(label);
    } catch (err) {
      flash(`${label} failed: ${(err as Error).message}`, true);
    }
  };

  const download = () => {
    if (!active) return;
    const blob = new Blob([active.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = active.name.replace(/ › /g, "_");
    a.click();
    URL.revokeObjectURL(url);
  };

  const onMount = (ed: editor.IStandaloneCodeEditor) => {
    editorRef.current = ed;
    ed.onDidChangeCursorPosition((e) => setCursor({ line: e.position.lineNumber, col: e.position.column }));
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) void addFiles(e.dataTransfer.files);
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) void addFiles(e.target.files);
    e.target.value = "";
  };

  const editorOptions: editor.IStandaloneEditorConstructionOptions = {
    readOnly: isReadOnly,
    wordWrap: wordWrap ? "on" : "off",
    minimap: {
      enabled: minimap,
      // Same defaults as VS Code: click a spot to jump there, drag the slider to scroll.
      side: "right",
      size: "proportional",
      scale: 1,
      showSlider: "mouseover",
      renderCharacters: true,
      maxColumn: 120,
      autohide: "none",
      // "// MARK: name" comments and #region blocks show as section headings in the minimap.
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
    <div
      className={`app ${dark ? "dark" : "light"}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.relatedTarget === null) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <header className="toolbar">
        <div className="brand">
          <FileCode2 size={18} />
          <span>File Viewer</span>
          <small>Monaco demo</small>
        </div>

        <div className="group">
          <button onClick={() => inputRef.current?.click()} title="Open files">
            <Upload size={15} /> Open
          </button>
          <input ref={inputRef} type="file" multiple hidden onChange={onPick} />
        </div>

        <div className="group">
          <select
            value={active?.language ?? "plaintext"}
            onChange={(e) => updateActive({ language: e.target.value })}
            disabled={!active}
            title="Language"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button onClick={() => transform(formatContent, "Formatted")} disabled={!active || diff} title="Format document">
            <Wand2 size={15} /> Format
          </button>
          <button onClick={() => transform(minifyContent, "Minified")} disabled={!active || diff} title="Minify">
            <Minimize2 size={15} />
          </button>
          <button onClick={() => runAction("actions.find")} disabled={!active || diff} title="Find (Ctrl+F)">
            <Search size={15} />
          </button>
          <button onClick={() => runAction("editor.foldAll")} disabled={!active || diff} title="Fold all">
            <FoldVertical size={15} />
          </button>
          <button onClick={() => runAction("editor.unfoldAll")} disabled={!active || diff} title="Unfold all">
            <UnfoldVertical size={15} />
          </button>
        </div>

        <div className="group">
          <button className={diff ? "on" : ""} onClick={() => setDiff((d) => !d)} disabled={!active} title="Compare with original">
            <GitCompare size={15} /> Diff
          </button>
          <button onClick={() => active && updateActive({ content: active.original })} disabled={!dirty} title="Reset to original">
            <RotateCcw size={15} />
          </button>
          <button onClick={download} disabled={!active} title="Download">
            <Download size={15} />
          </button>
        </div>

        <div className="group toggles">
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
          <select value={theme} onChange={(e) => setTheme(e.target.value)} title="Editor theme">
            {(["Monaco", "VS Code"] as const).map((group) => (
              <optgroup key={group} label={group}>
                {THEMES.filter((t) => t.group === group).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </header>

      <nav className="tabs">
        {files.map((f) => (
          <div
            key={f.id}
            className={`tab ${f.id === activeId ? "active" : ""}`}
            onClick={() => setActiveId(f.id)}
            title={f.name}
          >
            <span className="tab-name">
              {f.content !== f.original && <span className="dot">●</span>}
              {f.name}
            </span>
            <button
              className="close"
              onClick={(e) => {
                e.stopPropagation();
                closeFile(f.id);
              }}
              aria-label={`Close ${f.name}`}
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </nav>

      <main className="editor">
        {active ? (
          diff ? (
            <DiffViewer
              key={`diff-${active.id}`}
              original={active.original}
              modified={active.content}
              language={active.language}
              theme={theme}
              options={{ ...editorOptions, readOnly: true, originalEditable: false, renderSideBySide: true }}
              loading={<div className="empty">Loading Monaco…</div>}
            />
          ) : (
            <CodeEditor
              path={`file:///${active.id}/${encodeURIComponent(active.name)}`}
              value={active.content}
              language={active.language}
              theme={theme}
              onMount={onMount}
              onChange={(v) => updateActive({ content: v })}
              options={editorOptions}
              loading={<div className="empty">Loading Monaco…</div>}
            />
          )
        ) : (
          <div className="empty">
            <Upload size={36} />
            <p>Drop files here or click Open</p>
            <small>JSON, XML, EDI/EDIFACT/X12, CSV, code, Excel (as CSV), binaries (as hex)</small>
          </div>
        )}
        {dragging && <div className="dropzone">Drop to open</div>}
      </main>

      <footer className="status">
        {active ? (
          <>
            <span>{active.language}</span>
            <span>{formatBytes(active.size)}</span>
            <span>{lineCount.toLocaleString()} lines</span>
            {!diff && (
              <span>
                Ln {cursor.line}, Col {cursor.col}
              </span>
            )}
            {isReadOnly && <span>read-only</span>}
            {dirty && <span>modified</span>}
            {active.note && <span className="note">{active.note}</span>}
          </>
        ) : (
          <span>No file open</span>
        )}
        {message && <span className={`msg ${message.error ? "error" : ""}`}>{message.text}</span>}
      </footer>
    </div>
  );
}
