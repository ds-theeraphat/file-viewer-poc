import type * as Monaco from "monaco-editor";

import { registerEdifact } from "./edifact";
import { registerThemes } from "./themes";

export type MonacoApi = typeof Monaco;

let monacoPromise: Promise<MonacoApi> | null = null;

/**
 * Load Microsoft's `monaco-editor` once, on the client only (it touches `window`).
 * It is bundled with the app, not fetched from a CDN; monaco-editor >= 0.55 creates its own
 * web workers through `new URL(..., import.meta.url)`, so no MonacoEnvironment is needed.
 */
export function loadMonaco(): Promise<MonacoApi> {
  monacoPromise ??= import("monaco-editor")
    .then((monaco) => {
      registerEdifact(monaco);
      registerThemes(monaco);
      return monaco;
    })
    .catch((err: unknown) => {
      monacoPromise = null; // let the next mount retry
      throw err;
    });
  return monacoPromise;
}
