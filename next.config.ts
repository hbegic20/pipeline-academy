import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lesson YAML files are read on the server at build time.
  outputFileTracingIncludes: { "/learn/[lesson]": ["./content/lessons/**/*"] },
};

export default nextConfig;
