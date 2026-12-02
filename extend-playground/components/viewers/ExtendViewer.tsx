"use client";

import { useState } from "react";
import { CloudUpload, ExternalLink, Laptop, RefreshCw } from "lucide-react";
import { CodeEditor } from "@/components/MonacoEditor";
import { formatBytes } from "@/lib/file-utils";
import type { FileEntry } from "@/lib/file-types";
import { citedFieldCount, extractToJson, parseToMarkdown, type ExtendMode, type ExtendState } from "@/lib/extend";

type Props = {
  entry: FileEntry;
  mode: ExtendMode;
  theme: string;
  state: ExtendState | undefined;
  /** demo = run lib/extend-demo.ts in the browser (no key, nothing sent); otherwise call Extend. */
  onRun: (demo: boolean) => void;
};

const TITLE: Record<ExtendMode, string> = { parse: "Parse → Markdown", extract: "Extract → JSON fields" };
const ABOUT: Record<ExtendMode, string> = {
  parse: "Extend reads the document (OCR, tables, layout) and returns Markdown, one chunk per page.",
  extract: "Extend infers a schema from the document and returns the field values, with citations back to the page.",
};

/** Sends the file to Extend (only when asked) and shows the result in Monaco. */
export default function ExtendViewer({ entry, mode, theme, state, onRun }: Props) {
  const [raw, setRaw] = useState(false);

  if (!state || state.status === "error") {
    return (
      <div className="viewer">
        <div className="empty extend-intro">
          <CloudUpload size={36} />
          <strong>Extend · {TITLE[mode]}</strong>
          <p className="muted">{ABOUT[mode]}</p>
          <div className="extend-actions">
            <button className="on" onClick={() => onRun(true)}>
              <Laptop size={15} /> Local demo (no key)
            </button>
            <button onClick={() => onRun(false)}>
              <CloudUpload size={15} /> Send to Extend
            </button>
          </div>
          <p className="muted small">
            <strong>Local demo</strong> runs in your browser and sends nothing: same output format, but no OCR, no AI and no
            citations. Reads CSV, Excel, HTML, XML, text and text-based PDFs.
            <br />
            <strong>Send to Extend</strong> uploads {entry.name} ({formatBytes(entry.size)}) to extend.ai and needs EXTEND_API_KEY.
          </p>
          {state?.status === "error" && <p className="note error">{state.message}</p>}
        </div>
      </div>
    );
  }

  if (state.status === "running") {
    return (
      <div className="viewer">
        <div className="empty">
          <RefreshCw size={28} className="spin" />
          <p>Processing {entry.name}…</p>
        </div>
      </div>
    );
  }

  const { run } = state;
  const value = raw ? JSON.stringify(run, null, 2) : mode === "parse" ? parseToMarkdown(run) : extractToJson(run);
  const language = raw || mode === "extract" ? "json" : "markdown";

  return (
    <div className="viewer">
      <div className="subbar">
        <div className="seg">
          <button className={!raw ? "on" : ""} onClick={() => setRaw(false)}>
            {mode === "parse" ? "Markdown" : "Fields"}
          </button>
          <button className={raw ? "on" : ""} onClick={() => setRaw(true)}>
            Raw response
          </button>
        </div>
        {run.demo ? (
          <span className="badge warn" title="Generated in your browser by lib/extend-demo.ts. Nothing was sent to Extend.">
            DEMO · local, not from Extend
          </span>
        ) : (
          <span className="badge k-xml">Extend API</span>
        )}
        <span className="muted">
          {run.status} · {run.id}
          {mode === "parse" && ` · ${run.output?.chunks?.length ?? 0} chunks`}
          {mode === "extract" && !run.demo && ` · ${citedFieldCount(run)} fields with citations`}
          {run.usage?.credits !== undefined && ` · ${run.usage.credits} credits`}
          {run.cacheHit && " · cache hit"}
        </span>
        <span className="spacer" />
        {run.dashboardUrl && (
          <a className="link" href={run.dashboardUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={14} /> Dashboard
          </a>
        )}
        <button onClick={() => onRun(!!run.demo)} title={run.demo ? "Run the local demo again" : "Send again (uses credits)"}>
          <RefreshCw size={15} /> Re-run
        </button>
      </div>
      <div className="viewer-stage">
        <CodeEditor
          path={`extend:///${entry.id}/${mode}/${raw ? "raw" : "result"}`}
          value={value}
          language={language}
          theme={theme}
          options={{ readOnly: true, automaticLayout: true, wordWrap: "on", scrollBeyondLastLine: true, fontSize: 13 }}
          loading={<div className="empty">Loading Monaco…</div>}
        />
      </div>
    </div>
  );
}
