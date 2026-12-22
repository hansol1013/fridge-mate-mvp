import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendNotification } from "web-push";
import { addDays, todayKst } from "./dates";
import { SOON_DAYS_BEFORE } from "./inventory";
import { vapidPrivateKey, vapidPublicKey } from "./vapid";

// 금요일 밤 "곧 기한이 끝나는 재료가 N개 있어요" 알림 보내기 (slices.md S15, decisions.md D9·D15)

export type Subscription = { endpoint: string; p256dh: string; auth: string };

/** 알림 내용. 누르면 곧 기한이 끝나요 화면(S3)이 열린다 (public/sw.js 가 url 을 연다) */
export function decideMessage(count: number) {
  return { title: "냉장고 메이트", body: `곧 기한이 끝나는 재료가 ${count}개 있어요`, url: "/decide" };
}

/**
 * 가구별 곧 기한이 끝나는 재료 수. 규칙은 lib/inventory.ts endsSoon 과 같다:
 * 버리지 않고, 지우지 않고, 다 쓰지 않았고, 유통기한이 있고, 오늘(한국) ≥ 유통기한 − 7일.
 * 서버 열쇠(관리자)로 부르면 모든 가구, 로그인한 사람으로 부르면 RLS 로 내 가구만 센다.
 */
export async function countDecideByHousehold(supabase: SupabaseClient): Promise<Map<string, number>> {
  const lastDay = addDays(todayKst(), SOON_DAYS_BEFORE);
  const { data, error } = await supabase
    .from("items")
    .select("household_id")
    .is("done_at", null)
    .is("deleted_at", null)
    .is("used_up_at", null)
    .not("expires_on", "is", null)
    .lte("expires_on", lastDay)
    .returns<{ household_id: string }[]>();
  if (error) throw new Error(`곧 기한이 끝나는 재료를 세지 못했어요: ${error.code}`);
  const counts = new Map<string, number>();
  for (const row of data) counts.set(row.household_id, (counts.get(row.household_id) ?? 0) + 1);
  return counts;
}

/** 키가 없으면 null (설정 안 됨) */
function vapidDetails() {
  const publicKey = vapidPublicKey();
  const privateKey = vapidPrivateKey();
  if (!publicKey || !privateKey) return null;
  // subject: 푸시 서비스가 문제 있을 때 연락할 곳. 서비스 주소를 쓴다.
  return { subject: "https://fridge-mate-mvp.vercel.app", publicKey, privateKey };
}

export function pushReady(): boolean {
  return vapidDetails() !== null;
}

/**
 * 한 구독으로 보낸다. result: "sent" 보냄 / "gone" 만료된 구독(지워야 함) / "failed" 그 밖의 실패.
 * status: 푸시 서비스가 돌려준 번호 (원인 확인용)
 */
export async function sendPush(sub: Subscription, message: ReturnType<typeof decideMessage>) {
  const details = vapidDetails();
  if (!details) return { result: "failed" as const, status: 0 };
  try {
    await sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(message),
      { vapidDetails: details, TTL: 60 * 60 * 12, urgency: "normal" },
    );
    return { result: "sent" as const, status: 201 };
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return { result: "gone" as const, status };
    console.error("sendPush failed", { status, body: (e as { body?: string }).body?.slice(0, 200) });
    return { result: "failed" as const, status: status ?? -1 };
  }
}
