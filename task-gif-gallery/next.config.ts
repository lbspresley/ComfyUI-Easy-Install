import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Large multipart uploads (proxy / Node body limits still apply)
  experimental: {
    serverActions: {
      bodySizeLimit: "400mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
