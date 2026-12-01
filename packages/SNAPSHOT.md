# Snapshot of shared packages

Copied from hubsabai-platform-frontend, branch `fix/drag-drop-timezone`, commit `ae10acf1`, on 2026-12-01.
Packages: ui, utils, assets, typescript-config, file-content.

Changes made here, on purpose:
- ESLint removed (eslint.config.*, tsconfig.lint.json, lint scripts, eslint devDependencies).
- utils: hey-api codegen removed (openapi-ts.config.ts, heyapi:generate, @hey-api/openapi-ts,
  @hubsabai/backend-openapi-core, @workspace/hey-api-config). src/generated stays as committed;
  @hubsabai packages come from the on-prem Nexus, which this repo does not use.- ui/src/styles/globals.css: added an @source line for packages/file-viewer.

Do not edit anything else in these packages: they should stay comparable with the main repo.
