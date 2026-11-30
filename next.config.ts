import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md is the agent file here; stop `next dev` from writing AGENTS.md.
  agentRules: false,
  // PGlite ships WASM and data files the bundler must not touch.
  serverExternalPackages: ["@electric-sql/pglite"],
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
