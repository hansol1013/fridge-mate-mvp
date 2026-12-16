"use client";

import { useEffect } from "react";

// 알림을 눌렀을 때 열린 앱 화면을 알림 주소로 옮긴다 (slices.md S15).
// 아이폰은 서비스 워커의 client.navigate 가 잘 듣지 않아서, 서비스 워커(public/sw.js)가
// 보낸 { type: "navigate", url } 메시지를 받아 여기서 화면을 옮긴다.
export function SwNavigate() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; url?: string } | null;
      if (data?.type !== "navigate" || typeof data.url !== "string") return;
      const target = new URL(data.url, window.location.origin);
      if (target.origin !== window.location.origin) return; // 우리 사이트 주소만
      if (target.pathname + target.search !== window.location.pathname + window.location.search) {
        window.location.assign(target.pathname + target.search);
      }
    }
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, []);
  return null;
}
