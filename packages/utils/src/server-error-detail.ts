export type ServerErrorDetail = { message: string; stack?: string; path: string };

const MAX_ENTRIES = 50;

// Shared via globalThis: instrumentation.ts and route handlers are bundled separately.
const store = ((globalThis as { __serverErrors?: Map<string, ServerErrorDetail> }).__serverErrors ??= new Map());

// Next redacts server error messages in production builds; only Sandbox ("development") may expose them.
// HSB_ENVIRONMENT, not NEXT_PUBLIC_*: the build inlines that placeholder and folds `=== "development"` to false.
const isEnabled = () => process.env.HSB_ENVIRONMENT === "development";

/** Call from `onRequestError` in instrumentation.ts. */
export function recordServerError(error: unknown, path: string) {
  const { digest, message, stack } = error as Error & { digest?: string };
  if (!digest || !isEnabled()) return;

  store.set(digest, { message, stack, path });
  if (store.size > MAX_ENTRIES) store.delete(store.keys().next().value!);
}

/** Handler for `app/(public)/dev-tools/error-detail/[digest]/route.ts`. */
export function createErrorDetailRoute() {
  return async function GET(_request: Request, { params }: { params: Promise<{ digest: string }> }) {
    const detail = isEnabled() ? store.get((await params).digest) : undefined;
    if (!detail) return new Response(null, { status: 404 });

    return Response.json(detail, { headers: { "Cache-Control": "private, no-store" } });
  };
}
