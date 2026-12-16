"use server";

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
