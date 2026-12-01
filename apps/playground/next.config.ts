import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/utils", "@workspace/file-content", "@workspace/file-viewer"],
  reactCompiler: true,
};

export default nextConfig;
