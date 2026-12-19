import "server-only";
import type { ViewItem } from "./inventory";
import type { Storage } from "./local-items";
import { createClient } from "./supabase/server";

type ItemRow = {
  id: string;
  name: string;
  storage: Storage;
  expires_on: string | null;
  created_at: string;
  decision: "use" | "discard" | null;
  decided_by: string | null;
  decided_at: string | null;
  created_by: string;
  use_by: string | null;
  done_at: string | null;
};

// 로그인 뒤: 내 가구의 재료 (끝내지 않고, 지우지 않고, 다 쓰지 않은 것)와 정한 사람 이름.
// 읽기 권한은 RLS 가 같은 가구로 막는다. getAccount() 를 먼저 부른 뒤에만 쓴다 (<Suspense> 안).
export async function getHouseholdItems(householdId: string): Promise<ViewItem[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: members }] = await Promise.all([
    supabase
      .from("items")
      .select("id, name, storage, expires_on, created_at, decision, decided_by, decided_at, created_by, use_by, done_at")
      .eq("household_id", householdId)
      .is("done_at", null)
      .is("deleted_at", null) // 지운 재료는 숨긴다 (S12)
      .is("used_up_at", null) // 다 쓴 재료는 살 것으로 간다 (S13)
      .returns<ItemRow[]>(),
    // 같은 가구 구성원 이름 (profiles 읽기 규칙이 같은 가구만 허용)
    supabase.from("profiles").select("id, display_name"),
  ]);
  if (error) throw new Error(`재료를 불러오지 못했어요: ${error.code}`);

  const names = new Map((members ?? []).map((m) => [m.id as string, m.display_name as string]));
  return data.map(({ id, decided_by, created_by, ...rest }) => ({
    ...rest,
    key: id,
    decidedByName: decided_by ? (names.get(decided_by) ?? null) : null,
    createdByName: names.get(created_by) ?? null,
  }));
}

/** 재료 고르기(S1-1) 그리드용: 우리 가구가 전에 남긴 재료 이름과 구분 (최근 순, 같은 이름은 한 번) */
export async function getHouseholdItemNames(householdId: string): Promise<{ name: string; storage: Storage }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("name, storage")
    .eq("household_id", householdId)
    .is("deleted_at", null) // 지우거나 되돌린 재료 이름은 빼고, 다 쓴·버린 재료 이름은 남긴다
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<{ name: string; storage: Storage }[]>();
  const seen = new Set<string>();
  return (data ?? []).filter((row) => (seen.has(row.name) ? false : (seen.add(row.name), true)));
}
