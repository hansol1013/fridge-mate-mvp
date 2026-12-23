import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 알림 서비스 워커는 늘 새로 받는다 (slices.md S10)
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  partialPrefetching: true,
  experimental: {
    // 탭을 오갈 때 1분 안에 본 화면은 다시 받지 않고 바로 보여 준다 (2026-12-23 속도).
    // 내가 바꾼 것은 refresh() 가 바로 새로 받는다. 가족이 바꾼 것은 최대 1분 늦게 보일 수 있다.
    staleTimes: { dynamic: 60 },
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
