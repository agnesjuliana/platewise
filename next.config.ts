import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // dipakai docker/web.Dockerfile
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
