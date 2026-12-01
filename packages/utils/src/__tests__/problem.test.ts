// Run: pnpm --filter @workspace/utils test
import assert from "node:assert/strict";

import { attachRetryAfter, isProblemType, parseRetryAfter, PROBLEM_TYPES, problemSlug, toProblem } from "@workspace/utils/problem";

// Not a problem: network failure, HTML or text body, no numeric status.
assert.equal(toProblem(undefined), undefined);
assert.equal(toProblem("<html>"), undefined);
assert.equal(toProblem(new TypeError("fetch failed")), undefined);
assert.equal(toProblem({ title: "x" }), undefined);

// A checked problem keeps its checks.
const checked = toProblem({
  status: 422,
  type: "urn:hubsabai:problem:crud:unique-constraint-violation",
  title: "Unprocessable",
  traceId: "t-1",
  params: { rule: "x", n: 2 },
  checks: [{ type: "urn:hubsabai:problem:crud:unique-constraint-violation", outcome: "FAIL", pointer: "/alias", params: { a: "b", n: 1 } }],
});
assert.deepEqual(checked, {
  status: 422,
  type: "urn:hubsabai:problem:crud:unique-constraint-violation",
  title: "Unprocessable",
  traceId: "t-1",
  params: { rule: "x" },
  retryAfter: undefined,
  checks: [{ type: "urn:hubsabai:problem:crud:unique-constraint-violation", outcome: "FAIL", pointer: "/alias", params: { a: "b" } }],
});

// `violations` become FAIL checks; an empty pointer (the document itself) survives.
const legacy = toProblem({ status: 400, violations: [{ pointer: "", type: "urn:x:y", params: {} }, { pointer: "/f", type: "urn:x:z", params: { k: "v" } }] });
assert.deepEqual(legacy?.checks, [
  { type: "urn:x:y", outcome: "FAIL", pointer: "" },
  { type: "urn:x:z", outcome: "FAIL", pointer: "/f", params: { k: "v" } },
]);

// No checks: always an array. Entries without a type are dropped.
assert.deepEqual(toProblem({ status: 500 })?.checks, []);
assert.deepEqual(toProblem({ status: 400, checks: [{ outcome: "FAIL" }, "x"] })?.checks, []);

assert.equal(problemSlug("urn:hubsabai:problem:crud:code-immutable"), "code-immutable");
assert.equal(problemSlug("plain"), "plain");

// isProblemType matches the type of a problem, nothing else.
const provisioning = { status: 409, type: PROBLEM_TYPES.organizationProvisioningFailed };
assert.equal(isProblemType(provisioning, PROBLEM_TYPES.organizationProvisioningFailed), true);
assert.equal(isProblemType({ status: 409, type: "urn:hubsabai:problem:common:internal" }, PROBLEM_TYPES.organizationProvisioningFailed), false);
assert.equal(isProblemType(new Error("x"), PROBLEM_TYPES.organizationProvisioningFailed), false);

// Retry-After: seconds or an HTTP date.
assert.equal(parseRetryAfter("120"), 120);
assert.equal(parseRetryAfter(" 5 "), 5);
assert.equal(parseRetryAfter("Wed, 21 Oct 2015 07:28:10 GMT", Date.parse("Wed, 21 Oct 2015 07:28:00 GMT")), 10);
assert.equal(parseRetryAfter("Wed, 21 Oct 2015 07:28:10 GMT", Date.parse("Thu, 22 Oct 2015 07:28:00 GMT")), 0);
assert.equal(parseRetryAfter("soon"), undefined);
assert.equal(parseRetryAfter(null), undefined);

// attachRetryAfter: stamps object errors once, one interceptor per client.
let handler: ((error: unknown, response: Response | undefined) => unknown) | undefined;
let registered = 0;
const client = { interceptors: { error: { use(fn: typeof handler) { handler = fn; registered += 1; } } } };
attachRetryAfter(client);
attachRetryAfter(client);
assert.equal(registered, 1);

const withHeader = new Response(null, { status: 429, headers: { "retry-after": "7" } });
const error = { status: 429 };
handler?.(error, withHeader);
assert.equal(toProblem(error)?.retryAfter, 7);
assert.equal(toProblem(handler?.({ status: 503 }, new Response(null, { status: 503 })))?.retryAfter, undefined);
assert.equal(handler?.("text", withHeader), "text");

console.log("problem: ok");
