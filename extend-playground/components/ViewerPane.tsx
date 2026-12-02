"use client";

import { Download } from "lucide-react";
import KindIcon from "@/components/KindIcon";
import CodeViewer from "@/components/viewers/CodeViewer";
import EdiViewer from "@/components/viewers/EdiViewer";
import ExtendViewer from "@/components/viewers/ExtendViewer";
import { ExtendDocxViewer, ExtendPptxViewer, ExtendXlsxViewer } from "@/components/viewers/ExtendFileViewers";
import { THEMES } from "@/lib/monaco-themes";
import HexViewer from "@/components/viewers/HexViewer";
import { HtmlViewer, ImageViewer, PdfViewer } from "@/components/viewers/MediaViewers";
import TableViewer from "@/components/viewers/TableViewer";
import TreeViewer from "@/components/viewers/TreeViewer";
import { formatBytes } from "@/lib/file-utils";
import { KIND_INFO, VIEWER_LABEL, type FileEntry, type ViewerId } from "@/lib/file-types";
import type { ExtendMode, ExtendState } from "@/lib/extend";

type Props = {
  entry: FileEntry;
  viewer: ViewerId;
  theme: string;
  onViewerChange: (viewer: ViewerId) => void;
  onUpdate: (patch: Partial<FileEntry>) => void;
  /** Cached Extend results for this file, by mode. */
  extend: Partial<Record<ExtendMode, ExtendState>>;
  onRunExtend: (mode: ExtendMode, demo: boolean) => void;
};

function download(entry: FileEntry) {
  const data = entry.text ?? entry.bytes;
  const url = URL.createObjectURL(new Blob([data], { type: entry.mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = entry.name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Header (name, viewer switch, download) and the viewer chosen for the file's kind. */
export default function ViewerPane({ entry, viewer, theme, onViewerChange, onUpdate, extend, onRunExtend }: Props) {
  const viewers = KIND_INFO[entry.kind].viewers;
  const dirty = entry.text !== entry.originalText;
  const dark = THEMES.find((t) => t.id === theme)?.dark ?? true;

  // CodeViewer is not keyed so its toolbar settings (wrap, font size…) survive file switches.
  const body = (() => {
    switch (viewer) {
      case "code":
        return <CodeViewer entry={entry} theme={theme} onUpdate={onUpdate} />;
      case "hex":
        return <HexViewer entry={entry} theme={theme} />;
      case "table":
        return <TableViewer key={entry.id} entry={entry} />;
      case "tree":
        return <TreeViewer key={entry.id} entry={entry} />;
      case "edi":
        return <EdiViewer key={entry.id} entry={entry} />;
      case "image":
        return <ImageViewer key={entry.id} entry={entry} />;
      case "pdf":
        return <PdfViewer key={entry.id} entry={entry} />;
      case "html":
        return <HtmlViewer key={entry.id} entry={entry} />;
      case "xlsx-extend":
        return <ExtendXlsxViewer key={entry.id} entry={entry} dark={dark} />;
      case "docx-extend":
        return <ExtendDocxViewer key={entry.id} entry={entry} dark={dark} />;
      case "pptx-extend":
        return <ExtendPptxViewer key={entry.id} entry={entry} />;
      case "extend-md":
      case "extend-json": {
        const mode: ExtendMode = viewer === "extend-md" ? "parse" : "extract";
        return (
          <ExtendViewer
            key={`${entry.id}-${mode}`}
            entry={entry}
            mode={mode}
            theme={theme}
            state={extend[mode]}
            onRun={(demo) => onRunExtend(mode, demo)}
          />
        );
      }
    }
  })();

  return (
    <section className="viewer-pane">
      <div className="pane-head">
        <div className="pane-title">
          <KindIcon kind={entry.kind} size={16} />
          <strong title={entry.name}>{entry.name}</strong>
          <span className={`badge k-${entry.kind}`}>{KIND_INFO[entry.kind].label}</span>
          <span className="muted">{formatBytes(entry.size)}</span>
          {dirty && <span className="badge warn">modified</span>}
        </div>
        <span className="spacer" />
        <div className="seg" role="tablist" aria-label="Viewer">
          {viewers.map((v) => (
            <button key={v} role="tab" aria-selected={v === viewer} className={v === viewer ? "on" : ""} onClick={() => onViewerChange(v)}>
              {VIEWER_LABEL[v]}
            </button>
          ))}
        </div>
        <button onClick={() => download(entry)} title="Download">
          <Download size={15} />
        </button>
      </div>
      <div className="pane-body">{body}</div>
    </section>
  );
}
