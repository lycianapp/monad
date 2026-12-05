import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    optimizePackageImports: ["@mantine/core", "@mantine/hooks"],
  },
};

export default config;
