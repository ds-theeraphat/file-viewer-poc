/**
 * Server-side proxy to the Extend API (https://docs.extend.ai). Keeps EXTEND_API_KEY off the browser.
 *
 * POST multipart/form-data { file, mode: "parse" | "extract" }
 *   1. POST /files/upload  → file id
 *   2. POST /parse   (markdown, one chunk per page)      or
 *      POST /extract (schema inferred by Extend, citations on)
 * Returns Extend's run object as-is, or Extend's error body ({ code, message, ... }) with its HTTP status.
 *
 * Demo only: anyone who can reach this route spends the key's credits.
 */

export const runtime = "nodejs";
export const maxDuration = 300; // Extend's sync endpoints time out after 5 minutes.

const API_URL = process.env.EXTEND_API_URL ?? "https://api.extend.ai";
const API_VERSION = "2026-02-09";
const MAX_BYTES = 25 * 1024 * 1024;

type Result = { ok: boolean; status: number; body: Record<string, unknown> };

async function callExtend(path: string, key: string, init: RequestInit): Promise<Result> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${key}`, "x-extend-api-version": API_VERSION, ...init.headers },
  });
  const text = await res.text();
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    body = { code: "BAD_RESPONSE", message: text.slice(0, 500) };
  }
  return { ok: res.ok, status: res.status, body };
}

const error = (status: number, code: string, message: string) => Response.json({ code, message }, { status });

export async function POST(req: Request) {
  const key = process.env.EXTEND_API_KEY;
  if (!key) return error(500, "NO_API_KEY", "EXTEND_API_KEY is not set. Add it to .env.local; the dev server picks it up automatically.");

  const form = await req.formData();
  const file = form.get("file");
  const mode = form.get("mode");
  if (!(file instanceof File)) return error(400, "INVALID_REQUEST", "Missing file");
  if (mode !== "parse" && mode !== "extract") return error(400, "INVALID_REQUEST", 'mode must be "parse" or "extract"');
  if (file.size > MAX_BYTES) return error(413, "FILE_SIZE_TOO_LARGE", `This demo sends files up to ${MAX_BYTES / 1024 / 1024} MB`);

  try {
    const upload = new FormData();
    upload.append("file", file, file.name);
    const uploaded = await callExtend("/files/upload", key, { method: "POST", body: upload });
    if (!uploaded.ok) return Response.json(uploaded.body, { status: uploaded.status });

    const fileRef = { id: uploaded.body.id };
    const body =
      mode === "parse"
        ? { file: fileRef, config: { target: "markdown", chunkingStrategy: { type: "page" } } }
        : { file: fileRef, config: { advancedOptions: { citationsEnabled: true } } };
    const run = await callExtend(`/${mode}`, key, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return Response.json(run.body, { status: run.ok ? 200 : run.status });
  } catch (err) {
    return error(502, "UPSTREAM_UNREACHABLE", `Could not reach Extend: ${(err as Error).message}`);
  }
}
