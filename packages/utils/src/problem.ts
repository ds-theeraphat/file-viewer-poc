// The one reader of a failed request: screens get a `Problem`, never a raw error body.
// The shapes come from the spec (`./generated`, `pnpm --filter @workspace/utils heyapi:generate`); only the reading is written here.

import type { Check, CheckOutcome, HttpProblem, ProblemType } from "./generated/types.gen.ts";

export type { Check, CheckOutcome, ProblemType };

/** The failure a screen reads: the problem's own fields, plus `checks` (always an array) and `retryAfter`. */
export type Problem = Required<Pick<HttpProblem, "status">> &
  Pick<HttpProblem, "type" | "title" | "traceId"> & {
    /** Values for the text of `type` (a `CheckedProblem` carries them at the top). */
    params?: Record<string, string>;
    /** Seconds, from the `Retry-After` header (see `attachRetryAfter`). */
    retryAfter?: number;
    /** The `checks` of a validating route, plus the `violations` of any other, as FAIL. */
    checks: Check[];
  };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const str = (value: unknown) => (typeof value === "string" && value ? value : undefined);

function toParams(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string");
  return entries.length ? Object.fromEntries(entries) : undefined;
}

function toCheck(value: unknown, outcome?: CheckOutcome): Check | undefined {
  if (!isRecord(value)) return undefined;
  const type = str(value.type);
  if (!type) return undefined;
  const checkOutcome = outcome ?? (str(value.outcome) as CheckOutcome | undefined) ?? "FAIL";
  return {
    type,
    outcome: checkOutcome,
    ...(typeof value.pointer === "string" && { pointer: value.pointer }), // "" is the document itself
    ...(toParams(value.params) && { params: toParams(value.params) }),
    ...(str(value.dependsOn) && { dependsOn: str(value.dependsOn) }),
  };
}

function list(value: unknown, outcome?: CheckOutcome): Check[] {
  return Array.isArray(value) ? value.flatMap((item) => toCheck(item, outcome) ?? []) : [];
}

/**
 * The problem a failed request answered, or `undefined` for anything else (network failure, HTML or text body):
 * hey-api throws the parsed body, which carries no content type, so an object with a numeric `status` is the test.
 * A `violations` entry (`FieldError`: pointer, type, params) is a FAIL check, so one shape reaches the screens.
 */
export function toProblem(error: unknown): Problem | undefined {
  if (!isRecord(error) || typeof error.status !== "number") return undefined;
  const retryAfter = error.retryAfter;
  return {
    status: error.status,
    type: str(error.type) as ProblemType | undefined,
    title: str(error.title),
    traceId: str(error.traceId),
    params: toParams(error.params),
    retryAfter: typeof retryAfter === "number" ? retryAfter : undefined,
    checks: [...list(error.checks), ...list(error.violations, "FAIL")],
  };
}

/**
 * The problem types a screen branches on, each checked against the spec's `ProblemType`: a renamed or mistyped urn fails `typecheck`.
 * Add one here when a screen needs it; never write a urn at the call site.
 */
export const PROBLEM_TYPES = {
  organizationProvisioningFailed: "urn:hubsabai:problem:provisioning:organization-provisioning-failed",
  integrationPackageDeploymentChanged: "urn:hubsabai:problem:integration-package:integration-package-deployment-changed",
} as const satisfies Record<string, ProblemType>;

/** Whether a failure is the problem of this `type`. */
export function isProblemType(error: unknown, type: ProblemType): boolean {
  return toProblem(error)?.type === type;
}

// A proxy's HTML page is never worth logging whole.
const MAX_LOGGED_TEXT = 300;

/**
 * The log fields of a failure: the error as is (`err`, so pino prints an `Error` properly) and its problem (status, type,
 * traceId, checks) when it is one. For the log only, never the UI: `useProblemText` is the UI's one way.
 */
export function errorLogFields(error: unknown) {
  return { err: typeof error === "string" ? error.slice(0, MAX_LOGGED_TEXT) : error, problem: toProblem(error) };
}

/** The key of a problem or check type's text: the urn's last segment (`urn:hubsabai:problem:crud:code-immutable` → `code-immutable`). */
export function problemSlug(type: string): string {
  return type.slice(type.lastIndexOf(":") + 1);
}

/** `Retry-After` as seconds: a number of seconds, or an HTTP date. */
export function parseRetryAfter(value: string | null | undefined, now = Date.now()): number | undefined {
  const header = value?.trim();
  if (!header) return undefined;
  if (/^\d+$/.test(header)) return Number(header);
  const at = Date.parse(header);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - now) / 1000));
}

/** The slice of a hey-api client this needs, so the module stays free of any generated SDK. */
export interface RetryAfterClient {
  interceptors: {
    error: { use(fn: (error: unknown, response: Response | undefined) => unknown): unknown };
  };
}

const attached = new WeakSet<object>();

/** Sets `retryAfter` (seconds) on every object error a hey-api client throws from a response that sent the header. Once per client. */
export function attachRetryAfter<T extends RetryAfterClient>(client: T): T {
  if (attached.has(client)) return client;
  attached.add(client);

  client.interceptors.error.use((error, response) => {
    const seconds = parseRetryAfter(response?.headers.get("retry-after"));
    if (seconds !== undefined && isRecord(error) && error.retryAfter === undefined) {
      Object.defineProperty(error, "retryAfter", { value: seconds, configurable: true });
    }
    return error;
  });

  return client;
}
