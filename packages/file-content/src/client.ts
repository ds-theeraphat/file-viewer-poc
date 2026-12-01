/**
 * Loads a file-content proxy route as a Blob. Any `Content-Encoding` is already decoded by the browser.
 * A failed request throws the problem body (`toProblem` reads it), never the body saved as a file; one that is not JSON throws a plain `Error`.
 */
export async function fetchFileContent(
  url: string,
  { fetch: fetchImpl = fetch, signal }: { fetch?: typeof fetch; signal?: AbortSignal } = {},
): Promise<Blob> {
  const response = await fetchImpl(url, { signal });
  if (!response.ok) throw await failure(response, url);
  return response.blob();
}

// `status` lets the query client skip retries on 4xx, like the errors hey-api throws.
async function failure(response: Response, url: string) {
  const text = await response.text().catch(() => "");
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null && !Array.isArray(body)) {
      return { ...body, status: (body as { status?: unknown }).status ?? response.status };
    }
  } catch {
    // Not JSON (a proxy's HTML page): the plain error below.
  }
  return Object.assign(new Error(`Failed to load file content from ${url}: HTTP ${response.status}`), {
    status: response.status,
  });
}
