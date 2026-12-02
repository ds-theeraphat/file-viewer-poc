/**
 * Monaco's default worker loader starts a blob: worker that imports the worker module by a root-relative path
 * ("/_next/static/media/editorWebWorkerMain…js"). Under Turbopack a blob: worker has no base URL to resolve
 * that against, so the editor worker never starts (the dev "1 Issue" badge; no JSON validation, slower diff).
 * Creating each worker with `new Worker(new URL(…, import.meta.url))` lets Turbopack bundle and serve it itself.
 */
type MonacoEnvironment = { getWorker: (workerId: string, label: string) => Worker };

export function installMonacoWorkers() {
  if (typeof window === "undefined") return;
  const env: MonacoEnvironment = {
    getWorker(_workerId, label) {
      const options: WorkerOptions = { type: "module", name: label };
      switch (label) {
        case "json":
          return new Worker(new URL("../node_modules/monaco-editor/esm/vs/language/json/json.worker.js", import.meta.url), options);
        case "css":
        case "scss":
        case "less":
          return new Worker(new URL("../node_modules/monaco-editor/esm/vs/language/css/css.worker.js", import.meta.url), options);
        case "html":
        case "handlebars":
        case "razor":
          return new Worker(new URL("../node_modules/monaco-editor/esm/vs/language/html/html.worker.js", import.meta.url), options);
        case "typescript":
        case "javascript":
          return new Worker(new URL("../node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js", import.meta.url), options);
        default:
          return new Worker(new URL("../node_modules/monaco-editor/esm/vs/editor/editor.worker.js", import.meta.url), options);
      }
    },
  };
  (globalThis as { MonacoEnvironment?: MonacoEnvironment }).MonacoEnvironment = env;
}
