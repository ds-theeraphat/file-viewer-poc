"use client";

import { useState } from "react";
import { Maximize, Minus, Plus } from "lucide-react";
import type { FileEntry } from "@/lib/file-types";
import { useObjectUrl } from "@/lib/use-object-url";

/** PNG / JPG / GIF / SVG with fit and zoom. SVG uses the current (possibly edited) text. */
export function ImageViewer({ entry }: { entry: FileEntry }) {
  const url = useObjectUrl(entry.kind === "svg" ? (entry.text ?? "") : entry.bytes, entry.mime);
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const step = (factor: number) => setZoom((z) => Math.min(8, Math.max(0.1, (z === "fit" ? 1 : z) * factor)));

  return (
    <div className="viewer">
      <div className="subbar">
        <button className={zoom === "fit" ? "on" : ""} onClick={() => setZoom("fit")} title="Fit to pane">
          <Maximize size={15} /> Fit
        </button>
        <button className={zoom === 1 ? "on" : ""} onClick={() => setZoom(1)}>
          100%
        </button>
        <button onClick={() => step(1 / 1.25)} title="Zoom out">
          <Minus size={15} />
        </button>
        <span className="zoom">{zoom === "fit" ? "fit" : `${Math.round(zoom * 100)}%`}</span>
        <button onClick={() => step(1.25)} title="Zoom in">
          <Plus size={15} />
        </button>
        <span className="spacer" />
        {natural && (
          <span className="muted">
            {natural.w} × {natural.h} px · {entry.mime}
          </span>
        )}
      </div>
      <div className={`viewer-scroll img-stage ${zoom === "fit" ? "fit" : ""}`}>
        {url && (
          <img
            src={url}
            alt={entry.name}
            onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            style={zoom === "fit" || !natural ? undefined : { width: natural.w * zoom, maxWidth: "none" }}
          />
        )}
      </div>
    </div>
  );
}

/** The browser's built-in PDF viewer in an iframe. */
export function PdfViewer({ entry }: { entry: FileEntry }) {
  const url = useObjectUrl(entry.bytes, "application/pdf");
  return (
    <div className="viewer">
      <div className="viewer-stage">{url && <iframe className="frame" src={url} title={entry.name} />}</div>
    </div>
  );
}

/** Rendered HTML in a sandboxed iframe (no scripts, no same-origin access). */
export function HtmlViewer({ entry }: { entry: FileEntry }) {
  return (
    <div className="viewer">
      <div className="subbar">
        <span className="muted">Sandboxed preview: scripts and forms are disabled. Edits in the Code viewer show here.</span>
      </div>
      <div className="viewer-stage">
        <iframe className="frame" sandbox="" srcDoc={entry.text ?? ""} title={entry.name} />
      </div>
    </div>
  );
}
