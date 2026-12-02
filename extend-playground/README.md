# File Viewer – Monaco Demo

Standalone Next.js demo of a file viewer built on Microsoft Monaco Editor (`@monaco-editor/react`),
derived from the `exchange` app's package.json.

## Run

Requires Node.js 20+ and pnpm (or npm).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

## Features

- Open files via button or drag & drop (multiple files → tabs)
- Language auto-detect (extension + content sniff), manual override
- EDIFACT / X12 syntax highlighting (custom Monarch language)
- Format / minify: JSON, XML (`xml-formatter`), EDI (one segment per line); other languages use Monaco's formatter
- Find, fold all / unfold all, word wrap, minimap, font size, read-only, light/dark theme
- Diff view against the originally loaded content, reset, download
- Excel/ODS → one read-only CSV tab per sheet (`xlsx`)
- Binary files → read-only hex dump (first 64 KB)

## Differences from the monorepo package.json

`catalog:` and `workspace:*` only resolve inside the monorepo, so they are replaced with pinned
versions or removed. Packages not used by this demo (`react-pdf`, `pdfjs-dist`, `react-spreadsheet`,
`recharts`, `@tanstack/react-query`, `pino`, `@workspace/*`, etc.) were dropped.

Monaco itself is loaded at runtime by `@monaco-editor/react`'s loader (from the jsDelivr CDN);
the `monaco-editor` package is used for TypeScript types. To bundle Monaco locally instead, call
`loader.config({ monaco })` with an import of `monaco-editor` in a client component.
