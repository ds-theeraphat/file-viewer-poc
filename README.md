# File Viewer POC (AB#2255)

Private playground for the File Viewer V1 proposal. **Not the main repo**: nothing here goes into
hubsabai-platform-frontend until Max approves the proposal.

## Layout

| Path | What |
|---|---|
| `packages/file-viewer` | `@workspace/file-viewer`: one `<FileViewer>`, a MIME switch, the viewers |
| `packages/ui`, `utils`, `assets`, `typescript-config`, `file-content` | Snapshot of our shared packages, see [packages/SNAPSHOT.md](packages/SNAPSHOT.md) |
| `apps/playground` | Next app to try files: samples, open or drop your own |
| `scripts/check-components.mjs` | Fails when a package's `components.json` drifts from `packages/ui` |

## Run (WSL)

Node comes from fnm; use the Linux pnpm, not the Windows one on PATH.

```bash
npx pnpm@12.23.0 install
npx pnpm@12.23.0 dev            # http://localhost:3100
npx pnpm@12.23.0 typecheck
npx pnpm@12.23.0 test
npx pnpm@12.23.0 check:components
```

## Phase 1 status

- [x] Package skeleton, single entry point, MIME switch (`src/lib/mime.ts`)
- [x] Monaco: Microsoft's `monaco-editor` 0.58.0 directly, bundled (no CDN, no `@monaco-editor/react`)
- [x] EDI (EDIFACT / X12) highlighting and pretty print; JSON / XML pretty print
- [x] Editor themes: Monaco built-ins + VS Code ports
- [x] CSV: papaparse + `@tanstack/react-virtual` + `@workspace/ui` table parts
- [x] `useFileContent` on `@workspace/file-content` (browser decodes zstd)
- [ ] PDF, Excel (.xlsx), .xls fallback: Phase 2 (placeholders today)

## Deviations from the proposal, on purpose

- **CSV** uses our own parts (`@workspace/ui` table, `@tanstack/react-virtual` as in `@workspace/data-table`)
  instead of Extend's csv-viewer with glide-data-grid. Asked for: "use our packages where possible".
- **No ESLint.** The proposal's "lint rule" that stops screens importing viewer libraries is not here;
  a script check like `check-components.mjs` could do the same job.
