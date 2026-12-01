// The backend answers a failed request with the trace of that request in a response header; the first one present wins.
// `x-request-id` goes last: it only stands in when the gateway sends no trace id.
const TRACE_ID_HEADERS = ["x-trace-id", "trace-id", "x-b3-traceid", "traceparent", "x-request-id"];

/** The trace id a failed response carries; `traceparent` (`00-<trace-id>-<span-id>-<flags>`) is reduced to its trace id. */
export function traceIdFromResponse(response: Response | undefined): string | undefined {
  for (const name of TRACE_ID_HEADERS) {
    const value = response?.headers.get(name)?.trim();
    if (!value) continue;
    const id = name === "traceparent" ? value.split("-")[1] : value;
    if (id) return id;
  }
  return undefined;
}

/** The trace id attached to an error by `attachTraceId`, or sent in the problem body as `traceId`. */
export function getErrorTraceId(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const traceId = (error as Record<string, unknown>).traceId;
  return typeof traceId === "string" && traceId ? traceId : undefined;
}

/** The slice of a hey-api client this needs, so the module stays free of any generated SDK. */
export interface TraceableClient {
  interceptors: {
    error: { use(fn: (error: unknown, response: Response | undefined) => unknown): unknown };
  };
}

const attached = new WeakSet<object>();

/** Sets `traceId` on every error a hey-api client throws, from the failed response. Once per client. */
export function attachTraceId<T extends TraceableClient>(client: T): T {
  if (attached.has(client)) return client;
  attached.add(client);

  client.interceptors.error.use((error, response) => {
    const traceId = traceIdFromResponse(response);
    if (traceId && typeof error === "object" && error !== null && !getErrorTraceId(error)) {
      Object.defineProperty(error, "traceId", { value: traceId, configurable: true });
    }
    return error;
  });

  return client;
}
