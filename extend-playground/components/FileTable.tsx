"use client";

import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import KindIcon from "@/components/KindIcon";
import { formatBytes } from "@/lib/file-utils";
import { KIND_INFO, VIEWER_LABEL, type FileEntry, type FileKind } from "@/lib/file-types";

type SortKey = "name" | "kind" | "viewer" | "size" | "source";

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: "name", label: "Name" },
  { key: "kind", label: "Type" },
  { key: "viewer", label: "Viewer" },
  { key: "size", label: "Size", className: "num" },
  { key: "source", label: "Source" },
];

const sortValue = (e: FileEntry, key: SortKey): string | number =>
  key === "size" ? e.size : key === "kind" ? KIND_INFO[e.kind].label : key === "viewer" ? KIND_INFO[e.kind].viewers[0]! : e[key];

type Props = {
  entries: FileEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
};

/** Searchable, sortable list of files. Arrow keys move the selection. */
export default function FileTable({ entries, selectedId, onSelect, onRemove }: Props) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<FileKind | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);

  const kinds = [...new Set(entries.map((e) => e.kind))];
  const q = query.trim().toLowerCase();
  const filtered = entries.filter((e) => (kind === "all" || e.kind === kind) && (!q || e.name.toLowerCase().includes(q)));
  const rows = sort
    ? [...filtered].sort((a, b) => {
        const x = sortValue(a, sort.key);
        const y = sortValue(b, sort.key);
        return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir;
      })
    : filtered;

  const toggleSort = (key: SortKey) => setSort((s) => (s?.key !== key ? { key, dir: 1 } : s.dir === 1 ? { key, dir: -1 } : null));

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = rows.findIndex((r) => r.id === selectedId);
    const next = rows[Math.min(rows.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))];
    if (next) {
      onSelect(next.id);
      document.getElementById(`row-${next.id}`)?.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <section className="table-pane">
      <div className="pane-head">
        <strong>Files</strong>
        <span className="muted">
          {rows.length} of {entries.length}
        </span>
      </div>
      <div className="table-tools">
        <input className="search" type="search" placeholder="Search files…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={kind} onChange={(e) => setKind(e.target.value as FileKind | "all")} title="Filter by type">
          <option value="all">All types</option>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {KIND_INFO[k].label}
            </option>
          ))}
        </select>
      </div>
      <div className="table-scroll" tabIndex={0} onKeyDown={onKeyDown}>
        <table className="datatable">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.key} className={c.className} onClick={() => toggleSort(c.key)} title="Sort">
                  {c.label}
                  {sort?.key === c.key && (sort.dir === 1 ? " ▲" : " ▼")}
                </th>
              ))}
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const viewers = KIND_INFO[e.kind].viewers;
              return (
                <tr key={e.id} id={`row-${e.id}`} className={e.id === selectedId ? "selected" : ""} onClick={() => onSelect(e.id)}>
                  <td className="name-cell" title={e.name}>
                    <KindIcon kind={e.kind} />
                    <span>{e.name}</span>
                    {e.text !== e.originalText && <span className="dot">●</span>}
                  </td>
                  <td>
                    <span className={`badge k-${e.kind}`}>{KIND_INFO[e.kind].label}</span>
                  </td>
                  <td className="muted">
                    {VIEWER_LABEL[viewers[0]!]}
                    {viewers.length > 1 && <span className="more"> +{viewers.length - 1}</span>}
                  </td>
                  <td className="num">{formatBytes(e.size)}</td>
                  <td className="muted">{e.source}</td>
                  <td>
                    {e.source === "Uploaded" && (
                      <button
                        className="icon"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onRemove(e.id);
                        }}
                        aria-label={`Remove ${e.name}`}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="note">No files match.</div>}
      </div>
    </section>
  );
}
