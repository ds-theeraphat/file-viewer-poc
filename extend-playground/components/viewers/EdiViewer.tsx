"use client";

import { Fragment, useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import type { FileEntry } from "@/lib/file-types";

type Separators = { element: string; component: string; segment: string; release: string | null };
type Segment = { tag: string; elements: string[][] };
type Check = { label: string; ok: boolean; detail: string };
type Parsed = { standard: "EDIFACT" | "X12"; seps: Separators; segments: Segment[]; message: string; checks: Check[] };

const DESCRIPTIONS: Record<string, string> = {
  // EDIFACT
  UNA: "Service string advice",
  UNB: "Interchange header",
  UNG: "Functional group header",
  UNH: "Message header",
  BGM: "Beginning of message",
  DTM: "Date/time/period",
  FTX: "Free text",
  RFF: "Reference",
  NAD: "Name and address",
  CUX: "Currencies",
  LIN: "Line item",
  PIA: "Additional product id",
  IMD: "Item description",
  QTY: "Quantity",
  PRI: "Price details",
  MOA: "Monetary amount",
  TAX: "Duty/tax/fee details",
  UNS: "Section control",
  CNT: "Control total",
  UNT: "Message trailer",
  UNE: "Functional group trailer",
  UNZ: "Interchange trailer",
  // X12
  ISA: "Interchange control header",
  GS: "Functional group header",
  ST: "Transaction set header",
  BEG: "Beginning segment for PO",
  BIG: "Beginning segment for invoice",
  REF: "Reference identification",
  N1: "Party identification",
  N3: "Party location",
  N4: "Geographic location",
  PO1: "Baseline item data",
  PID: "Product description",
  IT1: "Baseline item data (invoice)",
  TDS: "Total monetary value summary",
  CTT: "Transaction totals",
  SE: "Transaction set trailer",
  GE: "Functional group trailer",
  IEA: "Interchange control trailer",
};

function tokenize(text: string, seps: Separators, isX12: boolean): Segment[] {
  const segments: Segment[] = [];
  let parts: string[][] = [];
  let element: string[] = [];
  let value = "";
  const tag = () => parts[0]?.[0] ?? "";
  const endElement = () => {
    element.push(value);
    parts.push(element);
    element = [];
    value = "";
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (seps.release && ch === seps.release && i + 1 < text.length) {
      value += text[++i];
    } else if (ch === "\r" || ch === "\n") {
      continue;
    } else if (ch === seps.segment) {
      endElement();
      segments.push({ tag: tag(), elements: parts.slice(1) });
      parts = [];
    } else if (ch === seps.element) {
      endElement();
    } else if (ch === seps.component && !(isX12 && tag() === "ISA")) {
      // ISA16 *is* the component separator, so don't split inside ISA.
      element.push(value);
      value = "";
    } else {
      value += ch;
    }
  }
  if (value.trim() || element.length || parts.length) {
    endElement();
    segments.push({ tag: tag(), elements: parts.slice(1) });
  }
  return segments.filter((s) => s.tag);
}

const el = (s: Segment | undefined, i: number) => s?.elements[i]?.join(":") ?? "";

/** Segment counts between header and trailer, compared with the trailer's declared count. */
function countChecks(segments: Segment[], open: string, close: string, label: string): Check[] {
  const checks: Check[] = [];
  let start = -1;
  segments.forEach((s, i) => {
    if (s.tag === open) start = i;
    if (s.tag === close && start >= 0) {
      const actual = i - start + 1;
      const declared = Number(el(s, 0));
      checks.push({ label: `${label} ${el(segments[start], 0) || checks.length + 1}`, ok: declared === actual, detail: `${close} says ${declared}, found ${actual} segments` });
      start = -1;
    }
  });
  return checks;
}

function groupCheck(segments: Segment[], trailer: string, inner: string, label: string): Check | null {
  const t = segments.find((s) => s.tag === trailer);
  if (!t) return null;
  const declared = Number(el(t, 0));
  const actual = segments.filter((s) => s.tag === inner).length;
  return { label, ok: declared === actual, detail: `${trailer} says ${declared}, found ${actual} ${inner}` };
}

function parseEdi(raw: string): Parsed {
  const text = raw.replace(/^﻿/, "").trimStart();
  if (text.startsWith("ISA")) {
    const segment = /[A-Za-z0-9\s]/.test(text[105] ?? "") ? "~" : text[105]!;
    const seps: Separators = { element: text[3]!, component: text[104] ?? ">", segment, release: null };
    const segments = tokenize(text, seps, true);
    const checks = [
      ...countChecks(segments, "ST", "SE", "Transaction"),
      groupCheck(segments, "GE", "ST", "Group (GE)"),
      groupCheck(segments, "IEA", "GS", "Interchange (IEA)"),
    ].filter((c): c is Check => !!c);
    const st = segments.find((s) => s.tag === "ST");
    return { standard: "X12", seps, segments, message: st ? `${el(st, 0)} (${segments.find((s) => s.tag === "GS")?.elements[7]?.[0] ?? "?"})` : "—", checks };
  }

  let seps: Separators = { component: ":", element: "+", release: "?", segment: "'" };
  let body = text;
  const prefix: Segment[] = [];
  if (text.startsWith("UNA")) {
    seps = { component: text[3]!, element: text[4]!, release: text[6] === " " ? null : text[6]!, segment: text[8]! };
    prefix.push({ tag: "UNA", elements: [[text.slice(3, 9)]] });
    body = text.slice(9);
  }
  const segments = [...prefix, ...tokenize(body, seps, false)];
  const checks = [...countChecks(segments, "UNH", "UNT", "Message"), groupCheck(segments, "UNZ", "UNH", "Interchange (UNZ)")].filter(
    (c): c is Check => !!c,
  );
  const unh = segments.find((s) => s.tag === "UNH");
  return { standard: "EDIFACT", seps, segments, message: unh?.elements[1]?.join(":") ?? "—", checks };
}

const show = (c: string) => (c === " " ? "␠" : c === "\n" ? "\\n" : c);

/** EDIFACT / X12 as a segment table with element columns and control-count checks. */
export default function EdiViewer({ entry }: { entry: FileEntry }) {
  const [filter, setFilter] = useState("");
  const parsed = useMemo(() => parseEdi(entry.text ?? ""), [entry]);
  const maxElements = Math.max(0, ...parsed.segments.map((s) => s.elements.length));
  const q = filter.trim().toUpperCase();
  const rows = parsed.segments.map((s, i) => ({ n: i + 1, s })).filter((r) => !q || r.s.tag.startsWith(q));

  return (
    <div className="viewer">
      <div className="subbar">
        <span className="badge">{parsed.standard}</span>
        <span>
          Message <strong>{parsed.message}</strong>
        </span>
        <span className="muted">
          {parsed.segments.length} segments · separators element <code>{show(parsed.seps.element)}</code> component{" "}
          <code>{show(parsed.seps.component)}</code> segment <code>{show(parsed.seps.segment)}</code>
          {parsed.seps.release && (
            <>
              {" "}
              release <code>{parsed.seps.release}</code>
            </>
          )}
        </span>
        <span className="spacer" />
        <input className="search" type="search" placeholder="Filter by tag (e.g. LIN)" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      {parsed.checks.length > 0 && (
        <div className="subbar checks">
          {parsed.checks.map((c) => (
            <span key={c.label} className={`check ${c.ok ? "ok" : "bad"}`} title={c.detail}>
              {c.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {c.label}: {c.detail}
            </span>
          ))}
        </div>
      )}
      <div className="viewer-scroll">
        <table className="datagrid edi">
          <thead>
            <tr>
              <th className="rownum">#</th>
              <th>Tag</th>
              <th>Description</th>
              {Array.from({ length: maxElements }, (_, i) => (
                <th key={i}>{String(i + 1).padStart(2, "0")}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ n, s }) => (
              <tr key={n}>
                <td className="rownum">{n}</td>
                <td className="tag">{s.tag}</td>
                <td className="muted">{DESCRIPTIONS[s.tag] ?? ""}</td>
                {Array.from({ length: maxElements }, (_, i) => (
                  <td key={i}>
                    {s.elements[i]?.map((c, j) => (
                      <Fragment key={j}>
                        {j > 0 && <span className="sep">{parsed.seps.component}</span>}
                        {c}
                      </Fragment>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
