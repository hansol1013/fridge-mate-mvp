"use client";

import { useEffect } from "react";

// 알림을 눌렀을 때 열린 앱 화면을 알림 주소로 옮긴다 (slices.md S15).
// 아이폰은 서비스 워커의 client.navigate 가 잘 듣지 않아서, 서비스 워커(public/sw.js)가
// 보낸 { type: "navigate", url } 메시지를 받아 여기서 화면을 옮긴다.
export function SwNavigate() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    function go(url: string) {
      const target = new URL(url, window.location.origin);
      if (target.origin !== window.location.origin) return; // 우리 사이트 주소만
      if (target.pathname + target.search !== window.location.pathname + window.location.search) {
        window.location.assign(target.pathname + target.search);
      }
    }

    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; url?: string } | null;
      if (data?.type === "navigate" && typeof data.url === "string") go(data.url);
    }

    // 알림을 누른 뒤 앱이 다시 보이면, 서비스 워커가 적어 둔 주소(2분 안)로 옮긴다
    async function checkPending() {
      if (document.visibilityState !== "visible" || !("caches" in window)) return;
      try {
        const cache = await caches.open("notify");
        const res = await cache.match("/__pending-nav");
        if (!res) return;
        await cache.delete("/__pending-nav");
        const { url, at } = (await res.json()) as { url?: string; at?: number };
        if (typeof url === "string" && typeof at === "number" && Date.now() - at < 2 * 60 * 1000) go(url);
      } catch {
        // 확인하지 못하면 그냥 둔다
      }
    }

    navigator.serviceWorker.addEventListener("message", onMessage);
    document.addEventListener("visibilitychange", checkPending);
    window.addEventListener("focus", checkPending);
    void checkPending();
    // 알림 파일(sw.js)이 바뀌었으면 바로 새 버전을 받는다
    void navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => undefined);
    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", checkPending);
      window.removeEventListener("focus", checkPending);
    };
  }, []);
  return null;
}
