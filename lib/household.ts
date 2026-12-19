import "server-only";
import { createClient } from "./supabase/server";

export type Invite = { token: string; expiresAt: string; expired: boolean };

// 같은 가구 구성원 이름 (들어온 순서). RLS 가 같은 가구만 보여 준다.
// getAccount() 를 먼저 부른 뒤에만 쓴다 (<Suspense> 안).
export async function getMembers(householdId: string): Promise<string[]> {
  const supabase = await createClient();
  const [{ data: members }, { data: profiles }] = await Promise.all([
    supabase
      .from("household_members")
      .select("user_id, joined_at")
      .eq("household_id", householdId)
      .order("joined_at"),
    supabase.from("profiles").select("id, display_name"),
  ]);
  const names = new Map((profiles ?? []).map((p) => [p.id as string, p.display_name as string]));
  return (members ?? []).map((m) => names.get(m.user_id as string) ?? "이름 없음");
}

// 이 가구의 가장 최근 초대 링크 (만료됐을 수도 있다)
export async function getLatestInvite(householdId: string): Promise<Invite | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("household_invites")
    .select("token, expires_at")
    .eq("household_id", householdId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const expired = new Date(data.expires_at).getTime() <= Date.now();
  return { token: data.token, expiresAt: data.expires_at, expired };
}

// 이번 달(한국 날짜) 이 가구가 재고 목록을 연 날 수 (slices.md S11). RLS 가 같은 가구 기록만 보여 준다.
// monthStart 는 "YYYY-MM-01" (한국 날짜)
export async function countListViewDays(householdId: string, monthStart: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("list_views")
    .select("viewed_on", { count: "exact", head: true })
    .eq("household_id", householdId)
    .gte("viewed_on", monthStart);
  return count ?? 0;
}
