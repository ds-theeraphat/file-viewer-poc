/**
 * Local stand-in for Extend when there is no API key. Runs in the browser, sends nothing anywhere,
 * and returns objects shaped like Extend's parse / extract runs (output.chunks[].content, output.value)
 * so the same viewer can show them. It is NOT Extend: no OCR, no layout model, no schema inference,
 * no citations. Images, Excel and Office files are refused: reading them needs OCR or a parser the app doesn't ship.
 */
import type { FileEntry } from "./file-types";
import type { ExtendMode, ExtendRun } from "./extend";
import { loadSheets } from "./sheets";

type Chunk = { markdown: string };

const cell = (v: string) => v.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();

function markdownTable(rows: string[][]): string {
  if (!rows.length) return "_(empty)_";
  const width = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => Array.from({ length: width }, (_, i) => cell(r[i] ?? ""));
  const [head, ...body] = rows;
  return [`| ${pad(head!).join(" | ")} |`, `|${" --- |".repeat(width)}`, ...body.map((r) => `| ${pad(r).join(" | ")} |`)].join("\n");
}

/** Header row + data rows → array of objects keyed by the header. */
function rowsToObjects(rows: string[][]): Record<string, string>[] {
  const [head = [], ...body] = rows;
  const keys = head.map((h, i) => h.trim() || `column_${i + 1}`);
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
}

/** "Key: value" lines → { Key: "value" }. */
function keyValues(lines: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of lines) {
    const m = /^\s*([A-Za-z][\w ./-]{0,40}?)\s*:\s*(.+)$/.exec(line);
    if (m && !out[m[1]!]) out[m[1]!] = m[2]!.trim();
  }
  return out;
}

// ---------- HTML ----------

function htmlToMarkdown(doc: Document): string {
  const out: string[] = [];
  const walk = (node: Element) => {
    for (const el of Array.from(node.children)) {
      const tag = el.tagName.toLowerCase();
      if (["script", "style", "head", "noscript"].includes(tag)) continue;
      if (/^h[1-6]$/.test(tag)) out.push(`${"#".repeat(Number(tag[1]))} ${el.textContent?.trim()}`);
      else if (tag === "table") out.push(markdownTable(tableRows(el)));
      else if (tag === "li") out.push(`- ${el.textContent?.trim()}`);
      else if (["p", "div", "section", "article", "main", "ul", "ol", "body"].includes(tag) && el.children.length) walk(el);
      else if (el.textContent?.trim()) out.push(el.textContent.trim());
    }
  };
  walk(doc.body);
  return out.join("\n\n");
}

const tableRows = (table: Element) =>
  Array.from(table.querySelectorAll("tr"), (tr) => Array.from(tr.querySelectorAll("th,td"), (c) => c.textContent?.trim() ?? ""));

// ---------- XML ----------

function xmlToValue(el: Element): unknown {
  const kids = Array.from(el.children);
  const attrs = Array.from(el.attributes);
  if (!kids.length && !attrs.length) return el.textContent?.trim() ?? "";
  const obj: Record<string, unknown> = {};
  for (const a of attrs) obj[`@${a.name}`] = a.value;
  for (const k of kids) {
    const v = xmlToValue(k);
    const prev = obj[k.tagName];
    obj[k.tagName] = prev === undefined ? v : Array.isArray(prev) ? [...prev, v] : [prev, v];
  }
  if (!kids.length && el.textContent?.trim()) obj["#text"] = el.textContent.trim();
  return obj;
}

function xmlToMarkdown(el: Element, depth = 0): string {
  const indent = "  ".repeat(depth);
  const kids = Array.from(el.children);
  const attrs = Array.from(el.attributes, (a) => `${a.name}=${a.value}`).join(", ");
  const head = `${indent}- **${el.tagName}**${attrs ? ` (${attrs})` : ""}`;
  if (!kids.length) return `${head}: ${el.textContent?.trim() ?? ""}`;
  return [head, ...kids.map((k) => xmlToMarkdown(k, depth + 1))].join("\n");
}

function parseXml(text: string): Element {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  const err = doc.querySelector("parsererror");
  if (err) throw new Error(`Invalid XML: ${err.textContent?.split("\n")[0]}`);
  return doc.documentElement;
}

// ---------- PDF (best effort: text drawn with Tj/TJ in plain or Flate streams) ----------

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join("");

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function unescapePdfString(s: string): string {
  return s.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, e: string) =>
    /^[0-7]/.test(e) ? String.fromCharCode(parseInt(e, 8)) : ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" } as Record<string, string>)[e] ?? e,
  );
}

/** One line per BT…ET text object; strings inside it joined with spaces. */
function textFromContent(content: string): string[] {
  const lines: string[] = [];
  for (const block of content.match(/BT[\s\S]*?ET/g) ?? []) {
    const parts: string[] = [];
    for (const m of block.matchAll(/\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\]]*)\]\s*TJ/g)) {
      const strings = m[0].match(/\((?:\\.|[^\\)])*\)/g) ?? [];
      parts.push(strings.map((s) => unescapePdfString(s.slice(1, -1))).join(""));
    }
    const line = parts.join(" ").trim();
    if (line) lines.push(line);
  }
  return lines;
}

async function pdfPages(bytes: Uint8Array): Promise<string[][]> {
  const raw = latin1(bytes);
  const pages: string[][] = [];
  // The stream's dictionary must belong to the same object (no "endobj" in between).
  const re = /\bobj\s*<<((?:(?!endobj)[\s\S])*?)>>\s*stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length;
    const dict = m[1]!;
    const direct = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict); // a number, not an indirect "5 0 R"
    const end = direct ? start + Number(direct[1]) : raw.indexOf("endstream", start);
    if (end < start) break;
    if (/\/Subtype\s*\/Image|\/Type\s*\/XObject|\/Length1/.test(dict)) continue; // images and fonts
    let data = bytes.subarray(start, end);
    if (/\/FlateDecode/.test(dict)) {
      try {
        data = await inflate(data);
      } catch {
        continue;
      }
    } else if (/\/Filter/.test(dict)) continue; // other encodings are not supported here
    const lines = textFromContent(latin1(data));
    if (lines.length) pages.push(lines);
  }
  return pages;
}

// ---------- entry points ----------

async function chunksFor(entry: FileEntry): Promise<{ chunks: Chunk[]; value: unknown }> {
  const text = entry.text ?? "";
  switch (entry.kind) {
    case "csv": {
      const sheets = await loadSheets(entry);
      return {
        chunks: sheets.map((s) => ({ markdown: `## ${s.name}\n\n${markdownTable(s.rows)}` })),
        value: sheets.length === 1 ? rowsToObjects(sheets[0]!.rows) : Object.fromEntries(sheets.map((s) => [s.name, rowsToObjects(s.rows)])),
      };
    }
    case "html": {
      const doc = new DOMParser().parseFromString(text, "text/html");
      return {
        chunks: [{ markdown: htmlToMarkdown(doc) }],
        value: {
          title: doc.querySelector("h1")?.textContent?.trim() ?? doc.title,
          tables: Array.from(doc.querySelectorAll("table"), (t) => rowsToObjects(tableRows(t))),
        },
      };
    }
    case "xml": {
      const root = parseXml(text);
      return { chunks: [{ markdown: xmlToMarkdown(root) }], value: { [root.tagName]: xmlToValue(root) } };
    }
    case "text": {
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      return { chunks: [{ markdown: text }], value: { fields: keyValues(lines), lines } };
    }
    case "pdf": {
      const pages = await pdfPages(entry.bytes);
      if (!pages.length) throw new Error("No text found. This PDF is probably scanned or uses an encoding the demo can't read — Extend's OCR (API key) is needed.");
      const lines = pages.flat();
      return { chunks: pages.map((p) => ({ markdown: p.join("\n\n") })), value: { fields: keyValues(lines), lines } };
    }
    default:
      throw new Error(
        `The local demo can't read ${entry.name}: images need OCR, and Excel/Office files need a parser the app doesn't ship. Use the real Extend API (API key).`,
      );
  }
}

export async function runExtendDemo(entry: FileEntry, mode: ExtendMode): Promise<ExtendRun> {
  const { chunks, value } = await chunksFor(entry);
  const common = { status: "PROCESSED", demo: true, usage: { credits: 0 }, cacheHit: false };
  if (mode === "parse") {
    return {
      ...common,
      id: "demo_parse_run",
      object: "parse_run",
      output: {
        chunks: chunks.map((c, i) => ({ type: "page", content: c.markdown, metadata: { pageRange: { start: i + 1, end: i + 1 } } })),
        metadata: { pages: chunks.length },
      },
    };
  }
  return { ...common, id: "demo_extract_run", object: "extract_run", output: { value, metadata: {} } };
}
