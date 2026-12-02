import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

// This app sits inside the file-viewer-poc repo but is its own project (own lockfile);
// pin the root so Next doesn't pick the repo root's pnpm-lock.yaml.
const root = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // This project does not use ESLint; skip the lint step during `next build`.
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    reactCompiler: true,
  },
  turbopack: { root },
  outputFileTracingRoot: root,
};

export default nextConfig;
