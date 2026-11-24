import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // DB 드라이버는 Next가 묶지 않고 Node에서 그대로 불러 쓴다 (PGlite는 wasm 파일을 쓴다)
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
