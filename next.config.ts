import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/learn/[lesson]": ["./content/lessons/**/*"] },
};

export default nextConfig;
