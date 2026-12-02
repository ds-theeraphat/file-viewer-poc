import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This project does not use ESLint; skip the lint step during `next build`.
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    reactCompiler: true,
  },
};

export default nextConfig;
