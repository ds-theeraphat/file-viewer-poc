// URL segments no organization may take as its code. Organizations live at /{code}/…, so each of
// these would be shadowed by something else: Exchange's top-level routes (apps/exchange/app), the
// bare-"/" placeholder (apps/exchange/lib/organization-instances.ts) and the gateway's own paths
// (tools/dev/apisix/apisix.yaml).
export const RESERVED_ORGANIZATION_CODES: ReadonlySet<string> = new Set([
  "admin",
  "api",
  "apisix",
  "dev-tools",
  "healthz",
  "logout",
  "onboarding",
  "organizations",
  "welcome",
]);

export function isReservedOrganizationCode(code: string): boolean {
  return RESERVED_ORGANIZATION_CODES.has(code.trim().toLowerCase());
}
