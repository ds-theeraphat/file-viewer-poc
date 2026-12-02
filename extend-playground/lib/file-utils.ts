/**
 * Text helpers for the viewers: Monaco language detection, formatting (JSON, XML, EDI), hex dumps.
 * No third-party code: the project uses only Monaco + Extend's viewers.
 */

/** Throws with the parser's message when the XML is not well-formed. Browser only (DOMParser). */
function assertWellFormedXml(xml: string) {
  const error = new DOMParser().parseFromString(xml, "application/xml").querySelector("parsererror");
  if (error) throw new Error(error.textContent?.split("\n")[0] || "Invalid XML");
}

const XML_TOKENS = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<\/?[^>]+>|[^<]+/g;

/** Pretty-print XML, two-space indent; an element holding only text stays on one line. */
function formatXml(xml: string): string {
  assertWellFormedXml(xml);
  const tokens = xml.match(XML_TOKENS) ?? [];
  const out: string[] = [];
  const pad = (depth: number) => "  ".repeat(depth);
  let depth = 0;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (!t.startsWith("<")) {
      if (t.trim()) out.push(pad(depth) + t.trim());
    } else if (t.startsWith("</")) {
      depth = Math.max(0, depth - 1);
      out.push(pad(depth) + t);
    } else if (t.endsWith("/>") || t.startsWith("<?") || t.startsWith("<!")) {
      out.push(pad(depth) + t); // self-closing, declaration, comment, CDATA, doctype
    } else {
      const next = tokens[i + 1];
      const after = tokens[i + 2];
      if (next !== undefined && !next.startsWith("<") && after?.startsWith("</")) {
        out.push(pad(depth) + t + next.trim() + after); // <Name>text</Name>
        i += 2;
      } else if (next?.startsWith("</")) {
        out.push(pad(depth) + t + next); // <Empty></Empty>
        i += 1;
      } else {
        out.push(pad(depth) + t);
        depth++;
      }
    }
  }
  return out.join("\n");
}

/** Drop the whitespace between tags. */
function minifyXml(xml: string): string {
  assertWellFormedXml(xml);
  return (xml.match(XML_TOKENS) ?? []).map((t) => (t.startsWith("<") ? t : t.trim())).join("");
}

export const LANGUAGES = [
  "plaintext",
  "json",
  "xml",
  "edifact",
  "csv",
  "html",
  "css",
  "javascript",
  "typescript",
  "yaml",
  "markdown",
  "sql",
  "ini",
  "shell",
] as const;

const EXTENSION_LANGUAGE: Record<string, string> = {
  json: "json",
  xml: "xml",
  xsd: "xml",
  svg: "xml",
  edi: "edifact",
  edifact: "edifact",
  x12: "edifact",
  csv: "csv",
  tsv: "csv",
  html: "html",
  htm: "html",
  css: "css",
  js: "javascript",
  mjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  yaml: "yaml",
  yml: "yaml",
  md: "markdown",
  sql: "sql",
  ini: "ini",
  sh: "shell",
};

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

export function looksLikeEdi(content: string): boolean {
  return /^\s*(UNA|UNB|ISA)[^A-Za-z0-9]/.test(content);
}

export function languageFor(name: string, content = ""): string {
  return EXTENSION_LANGUAGE[extensionOf(name)] ?? (looksLikeEdi(content) ? "edifact" : "plaintext");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** A file with NUL bytes near the start is treated as binary. */
export function isBinary(bytes: Uint8Array): boolean {
  const end = Math.min(bytes.length, 8192);
  for (let i = 0; i < end; i++) if (bytes[i] === 0) return true;
  return false;
}

export function hexDump(bytes: Uint8Array, limit = 64 * 1024): string {
  const lines: string[] = [];
  const end = Math.min(bytes.length, limit);
  for (let offset = 0; offset < end; offset += 16) {
    const chunk = bytes.subarray(offset, Math.min(offset + 16, end));
    const hex = Array.from(chunk, (b) => b.toString(16).padStart(2, "0")).join(" ");
    const ascii = Array.from(chunk, (b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${offset.toString(16).padStart(8, "0")}  ${hex.padEnd(47)}  ${ascii}`);
  }
  if (bytes.length > end) lines.push(`… ${formatBytes(bytes.length - end)} more not shown`);
  return lines.join("\n");
}

/** One EDI segment per line (EDIFACT `'`, X12 `~`); `?` escapes the next character in EDIFACT. */
function splitEdi(value: string): string {
  const terminator = value.includes("~") && !value.includes("'") ? "~" : "'";
  const segments: string[] = [];
  let current = "";
  for (let i = 0; i < value.length; i++) {
    const ch = value[i]!;
    if (ch === "\r" || ch === "\n") continue;
    if (ch === "?" && terminator === "'" && i + 1 < value.length) {
      current += ch + value[++i]!;
      continue;
    }
    current += ch;
    if (ch === terminator) {
      segments.push(current.trim());
      current = "";
    }
  }
  if (current.trim()) segments.push(current.trim());
  return segments.join("\n");
}

/**
 * Pretty-print. Returns `null` when this language has no formatter here,
 * so the caller can fall back to Monaco's own "Format Document".
 */
export function formatContent(content: string, language: string): string | null {
  switch (language) {
    case "json":
      return JSON.stringify(JSON.parse(content), null, 2);
    case "xml":
      return formatXml(content);
    case "edifact":
      return splitEdi(content);
    default:
      return null;
  }
}

/** Minify. Returns `null` when the language has no minifier. */
export function minifyContent(content: string, language: string): string | null {
  switch (language) {
    case "json":
      return JSON.stringify(JSON.parse(content));
    case "xml":
      return minifyXml(content);
    case "edifact":
      return content.replace(/\r?\n/g, "");
    default:
      return null;
  }
}
