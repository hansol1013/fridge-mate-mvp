"use server";

import { countDecideByHousehold, decideMessage, pushReady, sendPush, type Subscription } from "@/lib/push-send";
import { createClient } from "@/lib/supabase/server";

// 알림 구독 저장·삭제 (slices.md S10). 본인 구독만 저장·삭제한다.
// 누가 저장하는지(user_id)와 가구(household_id)는 화면에서 받지 않고 DB 함수가 로그인 정보로 정한다.

function clean(input: unknown): { endpoint: string; p256dh: string; auth: string } | null {
  if (!input || typeof input !== "object") return null;
  const { endpoint, p256dh, auth } = input as Record<string, unknown>;
  if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 1000) return null;
  if (typeof p256dh !== "string" || p256dh.length < 1 || p256dh.length > 200) return null;
  if (typeof auth !== "string" || auth.length < 1 || auth.length > 100) return null;
  return { endpoint, p256dh, auth };
}

export async function savePushSubscription(input: unknown): Promise<boolean> {
  const sub = clean(input);
  if (!sub) return false;
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: sub.endpoint,
    p_p256dh: sub.p256dh,
    p_auth: sub.auth,
  });
  if (error) console.error("savePushSubscription failed", { code: error.code, message: error.message });
  return !error;
}

export async function deletePushSubscription(endpoint: unknown): Promise<boolean> {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_push_subscription", { p_endpoint: endpoint });
  if (error) console.error("deletePushSubscription failed", { code: error.code, message: error.message });
  return !error;
}

/**
 * 시험 알림 (slices.md S15): 지금 로그인한 사람의 기기에만, 우리 가구의 곧 기한이 끝나는 재료 수로 보낸다.
 * 0개면 보내지 않는다 (금요일 밤 알림과 같은 규칙). 다른 사람의 기기로는 보낼 수 없다.
 */
export async function sendTestPush(): Promise<
  { ok: true; count: number; sent: number; status: number } | { ok: false; error: string }
> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { ok: false, error: "로그인이 필요해요" };
  if (!pushReady()) return { ok: false, error: "알림 키가 설정되지 않았어요" };

  // RLS: 내 가구의 재료만 세고, 내 구독만 읽는다
  const counts = await countDecideByHousehold(supabase);
  const count = [...counts.values()].reduce((a, b) => a + b, 0);
  if (count === 0) return { ok: true, count: 0, sent: 0, status: 0 };

  const { data: subs, error } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .returns<Subscription[]>();
  if (error) return { ok: false, error: "구독을 읽지 못했어요" };

  let sent = 0;
  let status = 0;
  for (const sub of subs) {
    const r = await sendPush(sub, decideMessage(count));
    const result = r.result;
    if (result !== "sent") status = r.status;
    if (result === "sent") sent++;
    if (result === "gone") await supabase.rpc("delete_push_subscription", { p_endpoint: sub.endpoint });
  }
  return { ok: true, count, sent, status };
}
