"use client";

/**
 * Hosts for Extend's open-source viewers (shadcn registry @extend, source extend-hq/ui, MIT), vendored into
 * components/extend by `shadcn add @extend/xlsx-viewer @extend/docx-viewer @extend/pptx-viewer`.
 * Only viewers built on Extend's own @extend-ai/* packages are used: the registry's pdf-viewer (EmbedPDF +
 * pdf-lib) and csv-viewer (papaparse + glide-data-grid) were removed to keep the app to Monaco + Extend.
 * Each sits in an `.extend-ui` box so the app's plain CSS leaves its shadcn controls alone.
 */
import { useState } from "react";
import { setWasmSource as setDocxWasmSource } from "@extend-ai/react-docx";
import { setWasmSource as setPptxWasmSource } from "@extend-ai/react-pptx";
import { DocxViewerPreview } from "@/components/extend/docx-viewer";
import { PptxViewerPreview } from "@/components/extend/pptx-viewer";
import { XlsxViewerPreview } from "@/components/extend/xlsx-viewer";
import type { FileEntry } from "@/lib/file-types";
import { useObjectUrl } from "@/lib/use-object-url";

const FILL = "h-full min-h-0 flex-1";

// react-docx and react-pptx parse in a worker that fetches its WASM by a root-relative path
// ("/_next/static/media/…"), which a Turbopack blob: worker can't resolve ("Failed to parse URL"). Even here
// Turbopack's `new URL(…, import.meta.url)` yields that root-relative href, so resolve it against the page URL
// and hand each library the absolute URL; they forward it to their worker. Must run before the first import.
const absolute = (asset: URL) => new URL(asset.href, window.location.href);
if (typeof window !== "undefined") {
  try {
    setDocxWasmSource(absolute(new URL("../../node_modules/@extend-ai/react-docx/dist/docx_wasm_bg.wasm", import.meta.url)));
  } catch {
    // Already initialised (e.g. after a hot reload): the source set the first time is still in use.
  }
  setPptxWasmSource(absolute(new URL("../../node_modules/@extend-ai/react-pptx/dist/pptx_wasm_bg.wasm", import.meta.url)));
}

/** @extend-ai/react-xlsx: every sheet with formatting, merges and search. */
export function ExtendXlsxViewer({ entry, dark }: { entry: FileEntry; dark: boolean }) {
  const url = useObjectUrl(entry.bytes, entry.mime);
  const [night, setNight] = useState(dark);
  return (
    <div className="extend-ui">
      {url && (
        <XlsxViewerPreview src={url} fileName={entry.name} isDark={night} onIsDarkChange={setNight} showUpload={false} className={FILL} />
      )}
    </div>
  );
}

/** @extend-ai/react-docx: read-only Word rendering with zoom and night mode. */
export function ExtendDocxViewer({ entry, dark }: { entry: FileEntry; dark: boolean }) {
  const url = useObjectUrl(entry.bytes, entry.mime);
  const [night, setNight] = useState(dark);
  return (
    <div className="extend-ui">
      {url && (
        <DocxViewerPreview src={url} fileName={entry.name} isDark={night} onIsDarkChange={setNight} showUpload={false} className={FILL} />
      )}
    </div>
  );
}

/** @extend-ai/react-pptx: slides with thumbnails, navigation and zoom. */
export function ExtendPptxViewer({ entry }: { entry: FileEntry }) {
  const url = useObjectUrl(entry.bytes, entry.mime);
  return <div className="extend-ui">{url && <PptxViewerPreview src={url} fileName={entry.name} showUpload={false} className={FILL} />}</div>;
}
