import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    // Room for 4 MB of papers plus the rest of the form. Vercel allows at most 4.5 MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  // The inbox button reads the Delmar files, so they must be copied to the server too.
  outputFileTracingIncludes: { "/": ["./data/samples/delmar-print-works/*"] },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
