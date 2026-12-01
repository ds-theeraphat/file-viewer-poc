"use client";

import { useMemo, useRef } from "react";
import Papa from "papaparse";
import { useVirtualizer } from "@tanstack/react-virtual";

import { CopyButton } from "@workspace/ui/components/copy-button";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table";

import { ToolbarSpacer, ViewerToolbar } from "./viewer-toolbar";

export type CsvViewerProps = {
  text: string;
};

const ROW_HEIGHT = 28;

/**
 * CSV / TSV as a virtualized table: papaparse for parsing (delimiter auto-detected),
 * @tanstack/react-virtual (same as @workspace/data-table) for rows, @workspace/ui table parts for look.
 * Parsing runs on the main thread; the ticket's trigger moves it to a worker if production sizes are slow.
 */
export function CsvViewer({ text }: CsvViewerProps) {
  const parsed = useMemo(() => Papa.parse<string[]>(text, { skipEmptyLines: "greedy" }), [text]);
  const [header = [], ...rows] = parsed.data;
  const columnCount = Math.max(header.length, ...rows.slice(0, 200).map((r) => r.length));

  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20,
  });
  const items = virtualizer.getVirtualItems();
  const padTop = items[0]?.start ?? 0;
  const padBottom = virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0);

  const columns = Array.from({ length: columnCount }, (_, i) => header[i] ?? `Column ${i + 1}`);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ViewerToolbar>
        <span className="text-muted-foreground text-xs">
          {rows.length.toLocaleString()} rows · {columnCount} columns · delimiter{" "}
          <code className="bg-muted rounded px-1">{JSON.stringify(parsed.meta.delimiter)}</code>
        </span>
        {parsed.errors.length > 0 && (
          <span className="text-warning text-xs">{parsed.errors.length.toLocaleString()} parse warnings</span>
        )}
        <ToolbarSpacer />
        <CopyButton value={text} label="Copy CSV" />
      </ViewerToolbar>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
        <table data-slot="table" className="w-max min-w-full caption-bottom text-xs">
          <TableHeader className="bg-muted sticky top-0 z-10">
            <TableRow>
              <TableHead className="text-muted-foreground w-12 text-right">#</TableHead>
              {columns.map((name, i) => (
                <TableHead key={i}>{name}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {padTop > 0 && (
              <tr aria-hidden style={{ height: padTop }}>
                <td colSpan={columnCount + 1} />
              </tr>
            )}
            {items.map((item) => {
              const row = rows[item.index] ?? [];
              return (
                <TableRow key={item.key} style={{ height: ROW_HEIGHT }}>
                  <TableCell className="text-muted-foreground text-right tabular-nums">{item.index + 1}</TableCell>
                  {columns.map((_, c) => (
                    <TableCell key={c} className="max-w-96 truncate" title={row[c]}>
                      {row[c]}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
            {padBottom > 0 && (
              <tr aria-hidden style={{ height: padBottom }}>
                <td colSpan={columnCount + 1} />
              </tr>
            )}
          </TableBody>
        </table>
      </div>
    </div>
  );
}
