"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FileCode2, Moon, Sun, Upload } from "lucide-react";
import { useTheme } from "next-themes";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { FileViewer, resolveViewer } from "@workspace/file-viewer";

import { SAMPLES } from "@/lib/samples";

type Entry = { id: string; name: string; mimeType: string; blob: Blob };

// Only called from event handlers (client), so server and client ids never disagree.
let counter = 0;
const nextId = () => `upload-${++counter}`;

function sampleEntries(): Entry[] {
  return SAMPLES.map((s, i) => ({
    id: `sample-${i}`,
    name: s.name,
    mimeType: s.mimeType,
    blob: new Blob([s.content()], { type: s.mimeType }),
  }));
}

export function Playground() {
  const [entries, setEntries] = useState<Entry[]>(sampleEntries);
  const [activeId, setActiveId] = useState<string | null>(() => entries[0]?.id ?? null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  const active = entries.find((e) => e.id === activeId) ?? null;

  const addFiles = (files: FileList) => {
    const added = Array.from(files).map((f) => ({ id: nextId(), name: f.name, mimeType: f.type, blob: f as Blob }));
    if (!added.length) return;
    setEntries((prev) => [...prev, ...added]);
    setActiveId(added[0]!.id);
  };

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) addFiles(e.target.files);
    e.target.value = "";
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  return (
    <div
      className="flex h-dvh flex-col"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.relatedTarget === null) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <header className="bg-background flex h-11 shrink-0 items-center gap-2 border-b px-3">
        <FileCode2 className="size-4" aria-hidden />
        <span className="text-sm font-semibold">File Viewer POC</span>
        <Badge variant="outline">AB#2255 · Phase 1</Badge>
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          <Upload aria-hidden /> Open files
        </Button>
        <input ref={inputRef} type="file" multiple hidden onChange={onPick} />
        <Button variant="ghost" size="icon" onClick={() => setTheme(dark ? "light" : "dark")} aria-label="Toggle theme">
          {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="bg-sidebar w-64 shrink-0 overflow-y-auto border-r p-2" aria-label="Files">
          <ul className="space-y-0.5">
            {entries.map((e) => {
              const kind = resolveViewer(e.mimeType, e.name).kind;
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(e.id)}
                    className={cn(
                      "hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs",
                      e.id === activeId && "bg-muted font-medium",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{e.name}</span>
                    <Badge variant="secondary">{kind}</Badge>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-muted-foreground mt-3 px-2 text-[0.625rem]">Drop files anywhere to add them.</p>
        </nav>

        <main className="bg-background relative min-w-0 flex-1">
          {active && (
            <div className="flex h-full flex-col">
              <div className="text-muted-foreground flex h-8 shrink-0 items-center gap-2 border-b px-3 text-xs">
                <span className="text-foreground font-medium">{active.name}</span>
                <span>{active.mimeType || "no MIME type"}</span>
                <span>{(active.blob.size / 1024).toFixed(1)} KB</span>
              </div>
              <div className="min-h-0 flex-1">
                <FileViewer
                  fileId={active.id}
                  blob={active.blob}
                  fileName={active.name}
                  mimeType={active.mimeType}
                  appearance={dark ? "dark" : "light"}
                />
              </div>
            </div>
          )}
          {dragging && (
            <div className="bg-primary/10 border-primary text-primary absolute inset-2 grid place-items-center rounded-lg border-2 border-dashed text-sm font-medium">
              Drop to open
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
