import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { Duplex, Readable } from "node:stream";
import { createZstdDecompress } from "node:zlib";

const PASSTHROUGH_HEADERS = [
  "cache-control",
  "content-disposition",
  "content-encoding",
  "content-length",
  "content-type",
  "etag",
  "last-modified",
];

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

/**
 * `fetch` that returns the body exactly as sent. Node's fetch (undici) decodes gzip/br/zstd but
 * keeps `Content-Encoding`, so forwarding its body would label decoded bytes as compressed.
 */
const rawFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  if (request.body) {
    throw new Error(`rawFetch only supports body-less requests, got ${request.method} ${request.url} with a body`);
  }

  const url = new URL(request.url);
  const send = url.protocol === "https:" ? httpsRequest : httpRequest;

  return new Promise((resolve, reject) => {
    const outgoing = send(
      url,
      { method: request.method, headers: Object.fromEntries(request.headers), signal: request.signal },
      (incoming) => {
        const headers = new Headers();
        for (let i = 0; i < incoming.rawHeaders.length; i += 2) {
          headers.append(incoming.rawHeaders[i]!, incoming.rawHeaders[i + 1]!);
        }

        const status = incoming.statusCode ?? 502;
        if (NULL_BODY_STATUSES.has(status)) incoming.resume();
        const body = NULL_BODY_STATUSES.has(status) ? null : (Readable.toWeb(incoming) as ReadableStream<Uint8Array>);
        resolve(new Response(body, { status, statusText: incoming.statusMessage ?? "", headers }));
      },
    );
    outgoing.on("error", reject);
    outgoing.end();
  });
};

export type FileContentRequestOptions = {
  headers: { "Accept-Encoding": string };
  fetch: typeof fetch;
  parseAs: "stream";
  signal: AbortSignal;
};

/** Calls a generated SDK file-content operation (exchange, admin-console, …) with `options` spread in. */
export type FileContentCall = (options: FileContentRequestOptions) => Promise<{ error?: unknown; response?: Response }>;

/**
 * Route-handler body for a file-content proxy. The upstream body is forwarded untouched, so a zstd
 * response reaches the browser still compressed and the browser decodes it natively.
 */
export async function proxyFileContent(request: Request, call: FileContentCall): Promise<Response> {
  // ponytail: q-values ignored, browsers never send `zstd;q=0`
  const acceptsZstd = /\bzstd\b/i.test(request.headers.get("accept-encoding") ?? "");
  const { error, response } = await call({
    headers: { "Accept-Encoding": acceptsZstd ? "zstd" : "identity" },
    fetch: rawFetch,
    parseAs: "stream",
    signal: request.signal,
  });

  if (!response) {
    const reason = error instanceof Error ? error.message : JSON.stringify(error);
    throw new Error(`File content upstream did not answer: ${reason}`, { cause: error });
  }

  if (!response.ok) {
    // hey-api has already read the error body into `error`.
    return new Response(typeof error === "string" ? error : JSON.stringify(error), {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    });
  }

  const headers = new Headers({ vary: "Accept-Encoding" });
  for (const name of PASSTHROUGH_HEADERS) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }

  let body = response.body;
  if (body && !acceptsZstd && headers.get("content-encoding") === "zstd") {
    // Upstream ignored `identity`: decode here so the browser never gets bytes it can't read.
    headers.delete("content-encoding");
    headers.delete("content-length");
    body = body.pipeThrough(Duplex.toWeb(createZstdDecompress()) as ReadableWritablePair<Uint8Array<ArrayBuffer>>);
  }

  return new Response(body, { status: response.status, headers });
}
