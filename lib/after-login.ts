import "server-only";
import { safeNextPath } from "./next-path";
import { ADD_RECEIPT_PATH } from "./receipt-handoff";
import type { createClient } from "./supabase/server";

// 로그인한 직후 갈 곳: 초대에서 왔으면 그 초대 주소(S9), 아니면 /
// 가구가 없으면 냉장고 화면이 /welcome 으로 보낸다. 여기서 또 확인하지 않는다 (2026-12-23 속도)
// 영수증 창에서 왔으면(S24) 가구를 먼저 정하고 그 창으로 간다.
// 메일 링크(/auth/callback)와 6자리 코드 입력이 같은 규칙을 쓴다.
export async function afterLoginPath(
  supabase: Awaited<ReturnType<typeof createClient>>,
  nextValue: unknown,
): Promise<string> {
  const next = safeNextPath(nextValue);
  if (!next) return "/";
  if (next !== ADD_RECEIPT_PATH) return next;

  const { data } = await supabase.auth.getClaims();
  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", data?.claims?.sub ?? "")
    .maybeSingle();
  return member ? next : `/welcome?next=${encodeURIComponent(next)}`;
}
