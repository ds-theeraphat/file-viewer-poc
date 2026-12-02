/** CSV / TSV → rows of strings. Shared by the basic Table viewer and the local Extend demo. */
import type { FileEntry } from "./file-types";

export type Sheet = { name: string; rows: string[][] };

/** RFC 4180-style CSV parser: quoted fields, doubled quotes, CRLF. */
export function parseCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function guessDelimiter(text: string): string {
  const newline = text.indexOf("\n");
  const firstLine = newline < 0 ? text : text.slice(0, newline);
  const counts = [",", ";", "\t", "|"].map((d) => [d, firstLine.split(d).length] as const);
  return counts.sort((a, b) => b[1] - a[1])[0]![0];
}

/** CSV / TSV only. Excel is shown by Extend's xlsx-viewer; there is no Excel parser in the app. */
export async function loadSheets(entry: FileEntry): Promise<Sheet[]> {
  if (entry.kind !== "csv") throw new Error(`${entry.name} is not CSV/TSV`);
  const text = entry.text ?? "";
  return [{ name: entry.name, rows: parseCsv(text, guessDelimiter(text)) }];
}
