"use client";

import { useMemo } from "react";
import { CodeEditor } from "@/components/MonacoEditor";
import { formatBytes, hexDump } from "@/lib/file-utils";
import type { FileEntry } from "@/lib/file-types";

/** Read-only offset / hex / ASCII dump of the bytes as opened. */
export default function HexViewer({ entry, theme }: { entry: FileEntry; theme: string }) {
  const dump = useMemo(() => hexDump(entry.bytes), [entry.bytes]);
  return (
    <div className="viewer">
      <div className="subbar">
        <span className="muted">
          {formatBytes(entry.size)} · {entry.mime} · offset / hex / ASCII · bytes as opened, read-only
        </span>
      </div>
      <div className="viewer-stage">
        <CodeEditor
          path={`hex:///${entry.id}`}
          value={dump}
          language="plaintext"
          theme={theme}
          options={{ readOnly: true, fontSize: 13, automaticLayout: true, scrollBeyondLastLine: true, wordWrap: "off" }}
          loading={<div className="empty">Loading Monaco…</div>}
        />
      </div>
    </div>
  );
}
