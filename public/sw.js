// 알림을 받는 서비스 워커 (slices.md S10). 화면을 닫아도 브라우저가 이 파일로 알림을 띄운다.
// 알림 보내기는 S15(금요일 밤 8시)에서 서버가 한다. 여기서는 받아서 보여 주고, 누르면 앱을 연다.

// 새 버전이 오면 바로 바꿔 쓴다 (예전 버전이 알림 누르기를 처리하지 않게)
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "냉장고 메이트";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/badge-96.png", // 안드로이드 위쪽 줄에 뜨는 한 색 그림
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = (event.notification.data && event.notification.data.url) || "/";
  const url = new URL(path, self.location.origin).href;
  // 아이폰은 앱을 앞으로 가져오기만 하고 주소를 안 바꿀 때가 있어서, 갈 주소를 적어 두고
  // 화면이 다시 보일 때 그 주소로 옮긴다 (app/sw-navigate.tsx). 2분 안에만 쓴다.
  const remember = caches
    .open("notify")
    .then((cache) => cache.put("/__pending-nav", new Response(JSON.stringify({ url, at: Date.now() }))))
    .catch(() => undefined);
  event.waitUntil(
    remember.then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      // 열린 앱 화면이 있으면 앞으로 가져와 알림 주소로 옮긴다 (S15: 곧 기한이 끝나요 /decide).
      // 아이폰은 client.navigate 가 잘 듣지 않으므로 화면에 메시지도 보낸다 (app/sw-navigate.tsx).
      const client = list.find((c) => c.url.startsWith(self.location.origin));
      if (client) {
        client.postMessage({ type: "navigate", url });
        return client.focus().then((focused) => {
          const target = focused || client;
          if (target.url !== url && "navigate" in target) return target.navigate(url).catch(() => undefined);
        });
      }
      return self.clients.openWindow(url);
    })),
  );
});
