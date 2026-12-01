/**
 * The MIME switch: the one place that decides which viewer renders a file.
 * Each format can be swapped (or given a fallback) here without touching the screens.
 */

export type ViewerChoice =
  | { kind: "text"; language: string; edi: boolean }
  | { kind: "csv" }
  | { kind: "pdf" }
  | { kind: "xlsx" }
  | { kind: "xls" }
  | { kind: "unsupported" };

/** MIME type → Monaco language. Same entries as the old viewer, plus the EDI language. */
const TEXT_MIME: Record<string, string> = {
  "application/json": "json",
  "text/plain": "plaintext",
  "application/xml": "xml",
  "text/xml": "xml",
  "application/edifact": "edifact",
  "application/edi-x12": "edifact",
  "application/x-yaml": "yaml",
  "application/yaml": "yaml",
  "text/html": "html",
  "text/css": "css",
  "text/markdown": "markdown",
  "application/javascript": "javascript",
  "text/javascript": "javascript",
  "application/sql": "sql",
};

const EDI_MIME = new Set(["application/edifact", "application/edi-x12"]);
const CSV_MIME = new Set(["text/csv", "application/csv", "text/tab-separated-values"]);
const PDF_MIME = new Set(["application/pdf"]);
const XLSX_MIME = new Set(["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);
const XLS_MIME = new Set(["application/vnd.ms-excel"]);

/** Used only when the MIME type is missing or generic (`application/octet-stream`). */
const EXTENSION: Record<string, ViewerChoice> = {
  json: { kind: "text", language: "json", edi: false },
  xml: { kind: "text", language: "xml", edi: false },
  edi: { kind: "text", language: "edifact", edi: true },
  edifact: { kind: "text", language: "edifact", edi: true },
  x12: { kind: "text", language: "edifact", edi: true },
  txt: { kind: "text", language: "plaintext", edi: false },
  log: { kind: "text", language: "plaintext", edi: false },
  yaml: { kind: "text", language: "yaml", edi: false },
  yml: { kind: "text", language: "yaml", edi: false },
  md: { kind: "text", language: "markdown", edi: false },
  html: { kind: "text", language: "html", edi: false },
  css: { kind: "text", language: "css", edi: false },
  js: { kind: "text", language: "javascript", edi: false },
  ts: { kind: "text", language: "typescript", edi: false },
  sql: { kind: "text", language: "sql", edi: false },
  csv: { kind: "csv" },
  tsv: { kind: "csv" },
  pdf: { kind: "pdf" },
  xlsx: { kind: "xlsx" },
  xls: { kind: "xls" },
};

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Normalise `Text/XML; charset=utf-8` → `text/xml`. */
export function normalizeMime(mimeType: string | undefined): string {
  return (mimeType ?? "").split(";")[0]!.trim().toLowerCase();
}

/** Pick the viewer for a file. The MIME type wins; the file extension is only a fallback. */
export function resolveViewer(mimeType: string | undefined, fileName = ""): ViewerChoice {
  const mime = normalizeMime(mimeType);

  if (CSV_MIME.has(mime)) return { kind: "csv" };
  if (PDF_MIME.has(mime)) return { kind: "pdf" };
  if (XLSX_MIME.has(mime)) return { kind: "xlsx" };
  if (XLS_MIME.has(mime)) return { kind: "xls" };

  const language = TEXT_MIME[mime];
  if (language) return { kind: "text", language, edi: EDI_MIME.has(mime) };

  const byExtension = EXTENSION[extensionOf(fileName)];
  if (byExtension) return byExtension;

  // Any other text/* still opens as plain text, like the old viewer.
  if (mime.startsWith("text/")) return { kind: "text", language: "plaintext", edi: false };
  return { kind: "unsupported" };
}
