"use client";

import { useEffect, useState } from "react";

import { fetchFileContent } from "@workspace/file-content/client";

export type FileContentState =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "ready"; blob: Blob; mimeType: string };

/**
 * Fetch a file-content URL as a Blob through @workspace/file-content.
 * The browser decodes `Content-Encoding: zstd` itself; nothing here knows about zstd.
 */
export function useFileContent(url: string | null): FileContentState {
  const [state, setState] = useState<{ url: string; value: FileContentState } | null>(null);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetchFileContent(url, { signal: controller.signal }).then(
      (blob) => setState({ url, value: { status: "ready", blob, mimeType: blob.type } }),
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ url, value: { status: "error", error } });
      },
    );
    return () => controller.abort();
  }, [url]);

  return url && state?.url === url ? state.value : { status: "loading" };
}
