/** Browser-side helpers for the /api/extend proxy. Response shapes follow docs.extend.ai (API 2026-02-09). */
import type { FileEntry } from "./file-types";

export type ExtendMode = "parse" | "extract";

export type ExtendRun = {
  id?: string;
  status?: string;
  failureReason?: string | null;
  failureMessage?: string | null;
  output?: {
    chunks?: { content?: string; type?: string; metadata?: { pageRange?: unknown } }[];
    metadata?: Record<string, unknown>;
    value?: unknown;
  };
  usage?: { credits?: number };
  cacheHit?: boolean;
  dashboardUrl?: string;
  /** Set by the local demo (lib/extend-demo.ts): generated in the browser, not by Extend. */
  demo?: boolean;
  [key: string]: unknown;
};

export type ExtendState =
  | { status: "running" }
  | { status: "done"; run: ExtendRun; at: number }
  | { status: "error"; message: string };

export async function runExtend(entry: FileEntry, mode: ExtendMode): Promise<ExtendRun> {
  const form = new FormData();
  form.append("file", new Blob([entry.bytes], { type: entry.mime }), entry.name);
  form.append("mode", mode);
  const res = await fetch("/api/extend", { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as ExtendRun & { code?: string; message?: string };
  if (!res.ok) throw new Error(`${data.code ?? `HTTP ${res.status}`}: ${data.message ?? "Request failed"}`);
  if (data.status === "FAILED") throw new Error(`${data.failureReason ?? "FAILED"}: ${data.failureMessage ?? ""}`);
  return data;
}

function pageLabel(range: unknown): string {
  if (range && typeof range === "object") {
    const r = range as { start?: number; end?: number };
    if (r.start !== undefined) return r.end !== undefined && r.end !== r.start ? `pages ${r.start}-${r.end}` : `page ${r.start}`;
  }
  return "";
}

/** Parse output as one Markdown document, with a comment marking where each chunk (page) starts. */
export function parseToMarkdown(run: ExtendRun): string {
  const chunks = run.output?.chunks ?? [];
  if (!chunks.length) return "<!-- Extend returned no chunks -->";
  return chunks
    .map((c, i) => `<!-- chunk ${i + 1}${pageLabel(c.metadata?.pageRange) ? ` · ${pageLabel(c.metadata?.pageRange)}` : ""} -->\n${c.content ?? ""}`)
    .join("\n\n");
}

/** Extracted field values (without the per-field metadata/citations). */
export function extractToJson(run: ExtendRun): string {
  return JSON.stringify(run.output?.value ?? null, null, 2);
}

/** Number of fields in output.metadata that carry at least one citation. */
export function citedFieldCount(run: ExtendRun): number {
  const meta = run.output?.metadata ?? {};
  return Object.values(meta).filter((m) => Array.isArray((m as { citations?: unknown[] })?.citations) && (m as { citations: unknown[] }).citations.length > 0)
    .length;
}
