// Self-check against a mock upstream: `pnpm --filter @workspace/file-content check`
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { zstdCompressSync, zstdDecompressSync } from "node:zlib";

import { proxyFileContent, type FileContentCall } from "../server.ts";

const text = '<order id="42"><line sku="A-1" qty="3"/></order>\n'.repeat(2000);
const compressed = zstdCompressSync(text);

// "honour" answers zstd only when asked; "always" mimics an upstream that ignores `identity`.
let upstreamMode: "honour" | "always" = "honour";
const upstream = createServer((req, res) => {
  const zstd = upstreamMode === "always" || req.headers["accept-encoding"] === "zstd";
  const body = zstd ? compressed : Buffer.from(text);
  res.writeHead(200, {
    "content-type": "application/xml",
    "content-length": body.length,
    ...(zstd && { "content-encoding": "zstd" }),
  });
  res.end(body);
});
await new Promise<void>((resolve) => upstream.listen(0, resolve));
const upstreamUrl = `http://localhost:${(upstream.address() as AddressInfo).port}/content`;

const call: FileContentCall = async ({ fetch, headers, signal }) => ({
  response: await fetch(upstreamUrl, { headers, signal }),
});

async function proxy(acceptEncoding: string) {
  const request = new Request("http://next.local/files/42/content", { headers: { "accept-encoding": acceptEncoding } });
  const response = await proxyFileContent(request, call);
  // A constructed Response never decodes, so these are the exact bytes the browser would receive.
  return { headers: response.headers, bytes: Buffer.from(await response.arrayBuffer()) };
}

try {
  const nodeFetch = await fetch(upstreamUrl, { headers: { "accept-encoding": "zstd" } });
  const nodeFetchBytes = Buffer.from(await nodeFetch.arrayBuffer());
  console.log(
    `Node ${process.version}: fetch() ${nodeFetchBytes.equals(compressed) ? "keeps" : "DECODES"} zstd bodies, ` +
      `content-encoding header after fetch = ${nodeFetch.headers.get("content-encoding")}`,
  );

  const zstd = await proxy("gzip, deflate, br, zstd");
  assert.equal(zstd.headers.get("content-encoding"), "zstd");
  assert.equal(zstd.headers.get("content-length"), String(compressed.length));
  assert.equal(zstd.headers.get("vary"), "Accept-Encoding");
  assert.ok(zstd.bytes.equals(compressed), "zstd browser: body must be the upstream's compressed bytes, untouched");
  assert.equal(zstdDecompressSync(zstd.bytes).toString(), text);

  const fallback = await proxy("gzip, deflate, br");
  assert.equal(fallback.headers.get("content-encoding"), null);
  assert.equal(fallback.bytes.toString(), text, "non-zstd browser: body must be plain");

  upstreamMode = "always";
  const decoded = await proxy("gzip, deflate");
  assert.equal(decoded.headers.get("content-encoding"), null);
  assert.equal(decoded.headers.get("content-length"), null);
  assert.equal(decoded.bytes.toString(), text, "upstream ignoring identity: proxy must decode server-side");

  console.log(
    `OK: zstd passthrough (${compressed.length} of ${text.length} bytes), identity fallback, server-side decode`,
  );
} finally {
  upstream.close();
}
