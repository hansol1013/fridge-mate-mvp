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
  created_by: string;
  done_at: string | null;
};

// 로그인 뒤: 내 가구의 재료 (버리지 않고, 지우지 않고, 다 쓰지 않은 것)와 남긴 사람 이름.
// 어느 가구인지는 RLS 가 정한다(내 가구만 읽힌다). <Suspense> 안에서만 쓴다.
export async function getHouseholdItems(): Promise<ViewItem[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: members }] = await Promise.all([
    supabase
      .from("items")
      .select("id, name, storage, expires_on, created_at, created_by, done_at")
      .is("done_at", null)
      .is("deleted_at", null) // 지운 재료는 숨긴다 (S12)
      .is("used_up_at", null) // 다 쓴 재료는 살 것으로 간다 (S13)
      .returns<ItemRow[]>(),
    // 같은 가구 구성원 이름 (profiles 읽기 규칙이 같은 가구만 허용)
    supabase.from("profiles").select("id, display_name"),
  ]);
  if (error) throw new Error(`재료를 불러오지 못했어요: ${error.code}`);

  const names = new Map((members ?? []).map((m) => [m.id as string, m.display_name as string]));
  return data.map(({ id, created_by, ...rest }) => ({
    ...rest,
    key: id,
    createdByName: names.get(created_by) ?? null,
  }));
}

/** 재료 고르기(S1-1) 그리드용: 우리 가구가 전에 남긴 재료 이름과 구분 (최근 순, 같은 이름은 한 번) */
export async function getHouseholdItemNames(): Promise<{ name: string; storage: Storage }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("items")
    .select("name, storage")
    .is("deleted_at", null) // 지우거나 되돌린 재료 이름은 빼고, 다 쓴·버린 재료 이름은 남긴다
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<{ name: string; storage: Storage }[]>();
  const seen = new Set<string>();
  return (data ?? []).filter((row) => (seen.has(row.name) ? false : (seen.add(row.name), true)));
}
