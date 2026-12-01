"use client";

import { useEffect, useState } from "react";

import { Skeleton } from "@workspace/ui/components/skeleton";

import { resolveViewer } from "../lib/mime";
import { CsvViewer } from "./csv-viewer";
import { NotAvailable } from "./not-available";
import { TextViewer } from "./text-viewer";

export type FileViewerProps = {
  /** Stable id for the file (e.g. the backend file id). */
  fileId: string;
  /** The content, already decoded: the browser undoes any `Content-Encoding` (zstd, gzip) itself. */
  blob: Blob;
  fileName: string;
  /** The real MIME type from the backend. Falls back to `blob.type`, then to the file extension. */
  mimeType?: string;
  /** The app's resolved color scheme (e.g. next-themes' `resolvedTheme`). */
  appearance?: "light" | "dark";
};

/** The single entry point. Screens render this and never import a viewer library themselves. */
export function FileViewer({ fileId, blob, fileName, mimeType, appearance = "light" }: FileViewerProps) {
  const choice = resolveViewer(mimeType || blob.type, fileName);
  const needsText = choice.kind === "text" || choice.kind === "csv";
  const text = useBlobText(needsText ? blob : null);

  switch (choice.kind) {
    case "text":
      return text === null ? (
        <Loading />
      ) : (
        <TextViewer
          key={fileId}
          fileId={fileId}
          text={text}
          language={choice.language}
          edi={choice.edi}
          appearance={appearance}
        />
      );
    case "csv":
      return text === null ? <Loading /> : <CsvViewer key={fileId} text={text} />;
    case "pdf":
      return <NotAvailable title="PDF viewer: Phase 2" description="The Extend PDF viewer (EmbedPDF) comes in Phase 2." />;
    case "xlsx":
      return <NotAvailable title="Excel viewer: Phase 2" description="The Extend xlsx viewer comes in Phase 2." />;
    case "xls":
      return (
        <NotAvailable title="Legacy .xls: Phase 2" description="Old .xls files get the SheetJS fallback in Phase 2." />
      );
    case "unsupported":
      return (
        <NotAvailable
          title="No preview for this file"
          description={`${fileName} (${mimeType || blob.type || "unknown type"}) has no viewer. Download it to open it.`}
        />
      );
  }
}

function Loading() {
  return <Skeleton className="h-full w-full rounded-none" />;
}

/** Read a Blob as UTF-8 text; `null` while reading. */
function useBlobText(blob: Blob | null): string | null {
  const [state, setState] = useState<{ blob: Blob; text: string } | null>(null);
  useEffect(() => {
    if (!blob) return;
    let alive = true;
    void blob.text().then((text) => alive && setState({ blob, text }));
    return () => {
      alive = false;
    };
  }, [blob]);
  return blob && state?.blob === blob ? state.text : null;
}
