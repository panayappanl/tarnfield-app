import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Room for 4 MB of papers plus the rest of the form. Vercel allows at most 4.5 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  // The inbox button reads the sample files, so they must be copied to the server too.
  outputFileTracingIncludes: { "/": ["./data/samples/**/*"] },
  cacheComponents: true,
  partialPrefetching: true,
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
