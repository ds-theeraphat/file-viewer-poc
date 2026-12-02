"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FileCode2, Upload } from "lucide-react";
import FileTable from "@/components/FileTable";
import ViewerPane from "@/components/ViewerPane";
import { runExtend, type ExtendMode, type ExtendState } from "@/lib/extend";
import { KIND_INFO, createEntry, type FileEntry, type ViewerId } from "@/lib/file-types";
import { THEMES } from "@/lib/monaco-themes";
import { buildSamples } from "@/lib/samples";

/** File table on the left, a viewer matched to the selected file's type on the right. */
export default function FileWorkspace() {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewerOf, setViewerOf] = useState<Record<string, ViewerId>>({});
  const [theme, setTheme] = useState("vs-dark");
  // Extend results per file id, so switching viewers or files never re-sends (and re-bills) a file.
  const [extendResults, setExtendResults] = useState<Record<string, Partial<Record<ExtendMode, ExtendState>>>>({});
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const dark = THEMES.find((t) => t.id === theme)?.dark ?? true;
  const selected = entries.find((e) => e.id === selectedId) ?? null;
  const viewer = selected ? (viewerOf[selected.id] ?? KIND_INFO[selected.kind].viewers[0]!) : null;

  const flash = (text: string, error = false) => {
    setMessage({ text, error });
    window.setTimeout(() => setMessage(null), 3500);
  };

  // shadcn popovers/menus portal to <body>, outside .app, so the dark class must be on <html> too.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    let alive = true;
    buildSamples().then(
      (samples) => {
        if (!alive) return;
        const loaded = samples.map((s) => createEntry(s.name, s.bytes, "Sample"));
        setEntries(loaded);
        setSelectedId((id) => id ?? loaded[0]?.id ?? null);
      },
      (err: Error) => alive && flash(`Could not build samples: ${err.message}`, true),
    );
    return () => {
      alive = false;
    };
  }, []);

  const addFiles = async (list: FileList) => {
    try {
      const loaded = await Promise.all(
        Array.from(list).map(async (f) => createEntry(f.name, new Uint8Array(await f.arrayBuffer()), "Uploaded")),
      );
      if (!loaded.length) return;
      setEntries((prev) => [...loaded, ...prev]);
      setSelectedId(loaded[0]!.id);
      flash(`Opened ${loaded.length} file(s)`);
    } catch (err) {
      flash(`Could not open file: ${(err as Error).message}`, true);
    }
  };

  const sendToExtend = async (entry: FileEntry, mode: ExtendMode, demo: boolean) => {
    const set = (state: ExtendState) => setExtendResults((m) => ({ ...m, [entry.id]: { ...m[entry.id], [mode]: state } }));
    set({ status: "running" });
    try {
      const run = demo ? await (await import("@/lib/extend-demo")).runExtendDemo(entry, mode) : await runExtend(entry, mode);
      set({ status: "done", run, at: Date.now() });
    } catch (err) {
      set({ status: "error", message: (err as Error).message });
    }
  };

  const update = (id: string, patch: Partial<FileEntry>) => setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));

  const remove = (id: string) => {
    const idx = entries.findIndex((e) => e.id === id);
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    if (id === selectedId) setSelectedId(next[Math.min(idx, next.length - 1)]?.id ?? null);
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
        <div className="tgroup">
          <button onClick={() => inputRef.current?.click()} title="Open files">
            <Upload size={15} /> Open
          </button>
          <input ref={inputRef} type="file" multiple hidden onChange={onPick} />
          <span className="muted">or drop files anywhere</span>
        </div>
        <div className="tgroup toggles">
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

      <div className="workspace">
        <FileTable entries={entries} selectedId={selectedId} onSelect={setSelectedId} onRemove={remove} />
        {selected && viewer ? (
          <ViewerPane
            entry={selected}
            viewer={viewer}
            theme={theme}
            onViewerChange={(v) => setViewerOf((m) => ({ ...m, [selected.id]: v }))}
            onUpdate={(patch) => update(selected.id, patch)}
            extend={extendResults[selected.id] ?? {}}
            onRunExtend={(mode, demo) => void sendToExtend(selected, mode, demo)}
          />
        ) : (
          <div className="empty">
            <Upload size={36} />
            <p>{entries.length ? "Select a file" : "Loading samples…"}</p>
          </div>
        )}
      </div>

      {dragging && <div className="dropzone">Drop to open</div>}
      {message && <div className={`toast ${message.error ? "error" : ""}`}>{message.text}</div>}
    </div>
  );
}
