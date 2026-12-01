// Run: pnpm --filter @workspace/utils test
import assert from "node:assert/strict";

import { attachTraceId, getErrorTraceId, traceIdFromResponse } from "@workspace/utils/trace-id";

const res = (headers: Record<string, string>) => new Response(null, { status: 500, headers });

assert.equal(traceIdFromResponse(undefined), undefined);
assert.equal(traceIdFromResponse(res({})), undefined);
assert.equal(traceIdFromResponse(res({ "x-trace-id": " abc " })), "abc");
assert.equal(
  traceIdFromResponse(res({ traceparent: "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01" })),
  "0af7651916cd43dd8448eb211c80319c",
);
assert.equal(traceIdFromResponse(res({ "x-request-id": "req-1", "x-trace-id": "t-1" })), "t-1");
assert.equal(traceIdFromResponse(res({ "x-request-id": "req-1" })), "req-1");

assert.equal(getErrorTraceId({ traceId: "t" }), "t");
assert.equal(getErrorTraceId({ traceId: "" }), undefined);
assert.equal(getErrorTraceId("t"), undefined);

// attachTraceId: stamps object errors once, leaves others alone, registers one interceptor per client.
let handler: ((error: unknown, response: Response | undefined) => unknown) | undefined;
let registered = 0;
const client = {
  interceptors: {
    error: {
      use(fn: typeof handler) {
        handler = fn;
        registered += 1;
      },
    },
  },
};
attachTraceId(client);
attachTraceId(client);
assert.equal(registered, 1);

const failure = { status: 500 };
assert.equal(handler!(failure, res({ "x-trace-id": "t-2" })), failure);
assert.equal(getErrorTraceId(failure), "t-2");
assert.equal(handler!("boom", res({ "x-trace-id": "t-3" })), "boom");
const noHeader = { status: 500 };
handler!(noHeader, res({}));
assert.equal(getErrorTraceId(noHeader), undefined);
// A trace id already in the problem body wins over the header.
const inBody = { traceId: "body-id" };
handler!(inBody, res({ "x-trace-id": "header-id" }));
assert.equal(inBody.traceId, "body-id");

console.log("trace-id: ok");
