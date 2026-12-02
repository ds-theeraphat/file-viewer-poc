"use client";

import { useEffect, useState } from "react";
import type { FileEntry } from "@/lib/file-types";
import { loadSheets, type Sheet } from "@/lib/sheets";

const ROW_LIMIT = 2000;

const isNumeric = (v: string) => v.trim() !== "" && !Number.isNaN(Number(v));

/** A..Z, AA..: spreadsheet-style column names. */
function columnName(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** CSV / TSV / Excel as a sortable, filterable grid (one tab per sheet). */
export default function TableViewer({ entry }: { entry: FileEntry }) {
  const [sheets, setSheets] = useState<Sheet[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [header, setHeader] = useState(true);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    loadSheets(entry).then(
      (s) => alive && setSheets(s),
      (err: Error) => alive && setError(err.message),
    );
    return () => {
      alive = false;
    };
  }, [entry]);

  if (error) return <div className="empty">Could not read table: {error}</div>;
  if (!sheets) return <div className="empty">Reading…</div>;

  const sheet = sheets[Math.min(sheetIndex, sheets.length - 1)]!;
  const headerRow = header ? sheet.rows[0] : undefined;
  const body = (header ? sheet.rows.slice(1) : sheet.rows).map((cells, i) => ({ n: i + 1, cells }));
  const colCount = Math.max(0, ...sheet.rows.map((r) => r.length));
  const columns = Array.from({ length: colCount }, (_, i) => headerRow?.[i] || columnName(i));

  const q = filter.trim().toLowerCase();
  const filtered = q ? body.filter((r) => r.cells.some((c) => c.toLowerCase().includes(q))) : body;
  const sorted = sort
    ? [...filtered].sort((a, b) => {
        const x = a.cells[sort.col] ?? "";
        const y = b.cells[sort.col] ?? "";
        const cmp = isNumeric(x) && isNumeric(y) ? Number(x) - Number(y) : x.localeCompare(y);
        return cmp * sort.dir;
      })
    : filtered;
  const shown = sorted.slice(0, ROW_LIMIT);

  const toggleSort = (col: number) =>
    setSort((s) => (s?.col !== col ? { col, dir: 1 } : s.dir === 1 ? { col, dir: -1 } : null));

  return (
    <div className="viewer">
      <div className="subbar">
        {sheets.length > 1 && (
          <div className="seg">
            {sheets.map((s, i) => (
              <button
                key={s.name}
                className={i === sheetIndex ? "on" : ""}
                onClick={() => {
                  setSheetIndex(i);
                  setSort(null);
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
        <input className="search" type="search" placeholder="Filter rows…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <label>
          <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> First row is header
        </label>
        <span className="spacer" />
        <span className="muted">
          {filtered.length.toLocaleString()} of {body.length.toLocaleString()} rows · {colCount} columns
        </span>
      </div>
      <div className="viewer-scroll">
        <table className="datagrid">
          <thead>
            <tr>
              <th className="rownum">#</th>
              {columns.map((c, i) => (
                <th key={i} onClick={() => toggleSort(i)} title="Sort">
                  {c}
                  {sort?.col === i && (sort.dir === 1 ? " ▲" : " ▼")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.n}>
                <td className="rownum">{r.n}</td>
                {columns.map((_, i) => {
                  const v = r.cells[i] ?? "";
                  return (
                    <td key={i} className={isNumeric(v) ? "num" : ""}>
                      {v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length > ROW_LIMIT && <div className="note">Showing the first {ROW_LIMIT.toLocaleString()} rows.</div>}
        {sorted.length === 0 && <div className="note">No rows match.</div>}
      </div>
    </div>
  );
}
