/** File kinds, the viewers each kind can be opened with, and the in-memory file entry. */
import { extensionOf, isBinary, languageFor, looksLikeEdi } from "./file-utils";

export type FileKind =
  | "json"
  | "xml"
  | "edi"
  | "csv"
  | "excel"
  | "pdf"
  | "image"
  | "svg"
  | "html"
  | "word"
  | "powerpoint"
  | "office"
  | "code"
  | "text"
  | "binary";
export type ViewerId =
  | "code"
  | "tree"
  | "table"
  | "edi"
  | "pdf"
  | "image"
  | "html"
  | "xlsx-extend"
  | "docx-extend"
  | "pptx-extend"
  | "extend-md"
  | "extend-json"
  | "hex";

/** Extend's parse and extract, for the file types Extend accepts (docs.extend.ai/general/supported-file-types). */
const EXTEND: ViewerId[] = ["extend-md", "extend-json"];

/** Label and viewers per kind. The first viewer is the default. */
export const KIND_INFO: Record<FileKind, { label: string; viewers: ViewerId[] }> = {
  json: { label: "JSON", viewers: ["code", "tree", "hex"] },
  xml: { label: "XML", viewers: ["code", "tree", ...EXTEND, "hex"] },
  edi: { label: "EDI", viewers: ["edi", "code", "hex"] },
  // Libraries are limited to Monaco + Extend's @extend-ai/* packages. CSV and PDF have no Extend package
  // (the registry's csv/pdf viewers sit on papaparse/glide and EmbedPDF/pdf-lib), so they use library-free viewers.
  csv: { label: "CSV", viewers: ["table", "code", ...EXTEND, "hex"] },
  // No fallback: the app ships no Excel parser, so old BIFF5 .xls (which react-xlsx rejects) is Hex only.
  excel: { label: "Excel", viewers: ["xlsx-extend", ...EXTEND, "hex"] },
  pdf: { label: "PDF", viewers: ["pdf", ...EXTEND, "hex"] },
  image: { label: "Image", viewers: ["image", ...EXTEND, "hex"] },
  svg: { label: "SVG", viewers: ["image", "code", "hex"] },
  html: { label: "HTML", viewers: ["html", "code", ...EXTEND, "hex"] },
  word: { label: "Word", viewers: ["docx-extend", ...EXTEND, "hex"] },
  powerpoint: { label: "PowerPoint", viewers: ["pptx-extend", ...EXTEND, "hex"] },
  // Older formats (.doc, .ppt, .odt, .rtf): no viewer, only Extend's API can read them.
  office: { label: "Office", viewers: [...EXTEND, "hex"] },
  code: { label: "Code", viewers: ["code", "hex"] },
  text: { label: "Text", viewers: ["code", ...EXTEND, "hex"] },
  binary: { label: "Binary", viewers: ["hex"] },
};

export const VIEWER_LABEL: Record<ViewerId, string> = {
  code: "Code",
  tree: "Tree",
  table: "Table",
  edi: "EDI segments",
  pdf: "PDF",
  "xlsx-extend": "Excel",
  "docx-extend": "Word",
  "pptx-extend": "PowerPoint",
  image: "Image",
  html: "Preview",
  "extend-md": "Extend · Markdown",
  "extend-json": "Extend · Extract",
  hex: "Hex",
};

const EXT_KIND: Record<string, FileKind> = {
  json: "json",
  xml: "xml",
  xsd: "xml",
  edi: "edi",
  edifact: "edi",
  x12: "edi",
  csv: "csv",
  tsv: "csv",
  xlsx: "excel",
  xlsm: "excel",
  xls: "excel",
  xlsb: "excel",
  ods: "excel",
  pdf: "pdf",
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  bmp: "image",
  ico: "image",
  avif: "image",
  svg: "svg",
  html: "html",
  htm: "html",
  docx: "word",
  dotx: "word",
  pptx: "powerpoint",
  doc: "office",
  odt: "office",
  rtf: "office",
  ppt: "office",
  js: "code",
  mjs: "code",
  ts: "code",
  tsx: "code",
  css: "code",
  sql: "code",
  yaml: "code",
  yml: "code",
  md: "code",
  ini: "code",
  sh: "code",
  txt: "text",
  log: "text",
};

const IMAGE_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  ico: "image/x-icon",
  avif: "image/avif",
  svg: "image/svg+xml",
};

const TEXT_KINDS = new Set<FileKind>(["json", "xml", "edi", "csv", "svg", "html", "code", "text"]);

export type Bytes = Uint8Array<ArrayBuffer>;

export type FileEntry = {
  id: string;
  name: string;
  kind: FileKind;
  mime: string;
  size: number;
  source: "Sample" | "Uploaded";
  bytes: Bytes;
  /** Current text (edits in the Code viewer land here); `null` for binary kinds. */
  text: string | null;
  /** Text as opened, for Diff and Reset. */
  originalText: string | null;
  /** Monaco language id. */
  language: string;
};

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((b, i) => bytes[i] === b);
}

export function detectKind(name: string, bytes: Uint8Array): FileKind {
  const byExtension = EXT_KIND[extensionOf(name)];
  if (byExtension) return byExtension;
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return "pdf";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]) || startsWith(bytes, [0xff, 0xd8, 0xff]) || startsWith(bytes, [0x47, 0x49, 0x46]))
    return "image";
  if (isBinary(bytes)) return "binary";
  const head = new TextDecoder().decode(bytes.subarray(0, 512)).trimStart();
  if (looksLikeEdi(head)) return "edi";
  if (head.startsWith("{") || head.startsWith("[")) return "json";
  if (/^<svg/i.test(head)) return "svg";
  if (/^(<!doctype html|<html)/i.test(head)) return "html";
  if (head.startsWith("<")) return "xml";
  return "text";
}

function mimeFor(name: string, kind: FileKind, bytes: Uint8Array): string {
  const byExtension = IMAGE_MIME[extensionOf(name)];
  if (byExtension) return byExtension;
  if (kind === "image") {
    if (startsWith(bytes, [0x89, 0x50])) return "image/png";
    if (startsWith(bytes, [0xff, 0xd8])) return "image/jpeg";
    return "image/gif";
  }
  if (kind === "pdf") return "application/pdf";
  if (kind === "html") return "text/html";
  if (kind === "json") return "application/json";
  if (kind === "xml") return "application/xml";
  if (kind === "csv") return "text/csv";
  return TEXT_KINDS.has(kind) ? "text/plain" : "application/octet-stream";
}

let counter = 0;

export function createEntry(name: string, bytes: Bytes, source: FileEntry["source"]): FileEntry {
  const kind = detectKind(name, bytes);
  const text = TEXT_KINDS.has(kind) ? new TextDecoder("utf-8").decode(bytes) : null;
  return {
    id: `f${++counter}`,
    name,
    kind,
    mime: mimeFor(name, kind, bytes),
    size: bytes.length,
    source,
    bytes,
    text,
    originalText: text,
    language: text === null ? "plaintext" : kind === "edi" ? "edifact" : languageFor(name, text),
  };
}
