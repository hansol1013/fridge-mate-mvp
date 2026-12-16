// 알림 상태 확인·구독 (slices.md S10). 브라우저에서만 부른다 ("use client" 컴포넌트 안에서).
// 알림용 공개 키(NEXT_PUBLIC_VAPID_PUBLIC_KEY)는 .env.local 과 Vercel 환경 변수에만 둔다.
// 키는 서버가 화면을 만들 때 읽어 넘겨준다(배포 때 코드에 박지 않는다). 키를 나중에 넣어도 다시 빌드할 필요가 없다.

export type PushState =
  | "checking"
  | "ios-guide" // ① 아이폰 Safari 에서 바로가기 없이 열림
  | "default" // ② 알림 허용 전
  | "granted" // ③ 허용됨 (이 기기의 구독이 있음)
  | "denied" // ④ 거절됨
  | "unsupported" // ⑤ 이 브라우저는 알림을 지원하지 않음
  | "no-key"; // 알림용 키를 아직 넣지 않음 (만드는 사람용)

export type SavedSubscription = { endpoint: string; p256dh: string; auth: string };

const SW_URL = "/sw.js";

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  // iPadOS 는 맥처럼 보이므로 터치 지원으로 가린다
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** 지금 이 기기의 알림 상태. register 가 true 면 서비스 워커를 등록한다(설정 화면). publicKey 가 없으면 "no-key" */
export async function readPushState(register: boolean, publicKey: string | null): Promise<{ state: PushState; sub: PushSubscription | null }> {
  if (isIOS() && !isStandalone()) return { state: "ios-guide", sub: null };
  if (!isSupported()) return { state: "unsupported", sub: null };
  if (Notification.permission === "denied") return { state: "denied", sub: null };

  const registration = register
    ? await navigator.serviceWorker.register(SW_URL, { scope: "/", updateViaCache: "none" })
    : await navigator.serviceWorker.getRegistration("/");
  const sub = registration ? await registration.pushManager.getSubscription() : null;
  if (Notification.permission === "granted" && sub) return { state: "granted", sub };
  if (!publicKey) return { state: "no-key", sub: null };
  return { state: "default", sub: null };
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** 알림 권한을 묻고 구독한다. 허용하면 구독, 거절하면 null */
export async function subscribePush(key: string | null): Promise<{ state: PushState; sub: PushSubscription | null }> {
  if (!key) return { state: "no-key", sub: null };
  const permission = await Notification.requestPermission();
  if (permission === "denied") return { state: "denied", sub: null };
  if (permission !== "granted") return { state: "default", sub: null };

  await navigator.serviceWorker.register(SW_URL, { scope: "/", updateViaCache: "none" });
  const registration = await navigator.serviceWorker.ready;
  const applicationServerKey = urlBase64ToUint8Array(key);
  if (applicationServerKey.length !== 65) throw new Error(`알림 키 모양이 달라요 (${applicationServerKey.length}바이트)`);
  const options = { userVisibleOnly: true, applicationServerKey };
  let sub = await registration.pushManager.getSubscription();
  if (!sub) {
    try {
      sub = await registration.pushManager.subscribe(options);
    } catch (e) {
      // 예전 키로 만든 구독이 남아 있으면 지우고 한 번 더 시도한다
      const old = await registration.pushManager.getSubscription();
      if (!old) throw e;
      await old.unsubscribe();
      sub = await registration.pushManager.subscribe(options);
    }
  }
  return { state: "granted", sub };
}

/** 서버에 저장할 모양으로 바꾼다 */
export function toSaved(sub: PushSubscription): SavedSubscription | null {
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return null;
  return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth };
}
