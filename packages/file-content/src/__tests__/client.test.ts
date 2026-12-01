// Run: pnpm --filter @workspace/file-content test
import assert from "node:assert/strict";

import { fetchFileContent } from "@workspace/file-content/client";

const respond = (body: string, status: number, type = "application/json") =>
  (async () => new Response(body, { status, headers: { "content-type": type } })) as typeof fetch;

const blob = await fetchFileContent("/f", { fetch: respond("hello", 200, "text/plain") });
assert.equal(await blob.text(), "hello");

// A problem body is thrown as is, with its status.
await assert.rejects(
  fetchFileContent("/f", { fetch: respond(JSON.stringify({ type: "urn:x:y", status: 404, traceId: "t" }), 404) }),
  { type: "urn:x:y", status: 404, traceId: "t" },
);
// A body without a status gets the HTTP one.
await assert.rejects(fetchFileContent("/f", { fetch: respond('{"title":"x"}', 502) }), { title: "x", status: 502 });
// HTML or text: a plain Error that still carries the status.
await assert.rejects(fetchFileContent("/f", { fetch: respond("<html>", 502, "text/html") }), {
  status: 502,
  message: "Failed to load file content from /f: HTTP 502",
});

console.log("file-content client: ok");
