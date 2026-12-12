import "server-only";
import { safeNextPath } from "./next-path";
import type { createClient } from "./supabase/server";

// 로그인한 직후 갈 곳: 초대에서 왔으면 그 초대 주소(S9), 가구가 없으면 /welcome, 있으면 /
// 메일 링크(/auth/callback)와 6자리 코드 입력이 같은 규칙을 쓴다.
export async function afterLoginPath(
  supabase: Awaited<ReturnType<typeof createClient>>,
  nextValue: unknown,
): Promise<string> {
  const next = safeNextPath(nextValue);
  if (next) return next;

  const { data } = await supabase.auth.getClaims();
  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", data?.claims?.sub ?? "")
    .maybeSingle();
  return member ? "/" : "/welcome";
}
