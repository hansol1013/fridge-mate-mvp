import type { MetadataRoute } from "next";

// 홈 화면 앱 설정 (slices.md S10). 홈 화면에 추가하면 주소창 없이 앱처럼 열린다.
// 아이폰은 이렇게 홈 화면에 추가한 앱에서만 알림을 받을 수 있다 (iOS 16.4 이상, decisions.md D15).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "냉장고 메이트",
    short_name: "냉장고 메이트",
    description: "냉장고 재료를 관리하고 버리지 않고 챙겨 먹게 돕는 서비스",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      // 안드로이드가 동그라미 등으로 잘라도 로고가 안쪽에 있어서 그대로 쓴다
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
