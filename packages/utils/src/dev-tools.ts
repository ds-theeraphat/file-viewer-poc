const DEV_TOOLS_ENVIRONMENTS: ReadonlySet<string> = new Set(["development"]);

/** Dev tools (descriptors, file viewer, …) show in local development and on the deployed dev environment only. */
export function isDevToolsEnabled(environment?: string): boolean {
  return process.env.NODE_ENV === "development" || DEV_TOOLS_ENVIRONMENTS.has(environment ?? "");
}
