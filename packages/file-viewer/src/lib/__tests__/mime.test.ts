import { test } from "node:test";
import assert from "node:assert/strict";

import { normalizeMime, resolveViewer } from "../mime.ts";

test("normalizeMime drops parameters and case", () => {
  assert.equal(normalizeMime("Text/XML; charset=utf-8"), "text/xml");
  assert.equal(normalizeMime(undefined), "");
});

test("MIME type picks the viewer", () => {
  assert.deepEqual(resolveViewer("application/json"), { kind: "text", language: "json", edi: false });
  assert.deepEqual(resolveViewer("application/edifact"), { kind: "text", language: "edifact", edi: true });
  assert.deepEqual(resolveViewer("text/csv"), { kind: "csv" });
  assert.deepEqual(resolveViewer("application/pdf"), { kind: "pdf" });
  assert.deepEqual(
    resolveViewer("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
    { kind: "xlsx" },
  );
  assert.deepEqual(resolveViewer("application/vnd.ms-excel"), { kind: "xls" });
});

test("MIME type wins over the extension", () => {
  assert.deepEqual(resolveViewer("text/csv", "orders.json"), { kind: "csv" });
});

test("extension is the fallback for a missing or generic MIME type", () => {
  assert.deepEqual(resolveViewer("application/octet-stream", "INVOIC.edi"), {
    kind: "text",
    language: "edifact",
    edi: true,
  });
  assert.deepEqual(resolveViewer(undefined, "report.XLSX"), { kind: "xlsx" });
});

test("unknown text/* opens as plain text; anything else is unsupported", () => {
  assert.deepEqual(resolveViewer("text/x-something"), { kind: "text", language: "plaintext", edi: false });
  assert.deepEqual(resolveViewer("image/png", "logo.png"), { kind: "unsupported" });
});
