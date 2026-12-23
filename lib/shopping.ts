import "server-only";
import type { Storage } from "./local-items";
import { createClient } from "./supabase/server";

// 살 것 목록 (slices.md S13, decisions.md D16). 어느 가구인지는 RLS 가 정한다(내 가구만 읽힌다).
// <Suspense> 안에서만 쓴다.

export type ShoppingSource = "used_up" | "search" | "recipe";

export type ShoppingItem = {
  id: string;
  name: string;
  storage: Storage;
  source: ShoppingSource;
  /** 담은 사람 이름 (2026-12-19 사용자: 나도 "나"가 아니라 늘 이름) */
  createdByName: string | null;
  created_at: string;
};

/** 아직 사지도 빼지도 않은 살 것. 먼저 담은 순 */
export async function getShoppingItems(): Promise<ShoppingItem[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: members }] = await Promise.all([
    supabase
      .from("shopping_items")
      .select("id, name, storage, source, created_by, created_at")
      .is("resolution", null)
      .order("created_at", { ascending: true })
      .returns<(Omit<ShoppingItem, "createdByName"> & { created_by: string })[]>(),
    supabase.from("profiles").select("id, display_name"),
  ]);
  if (error) throw new Error(`살 것을 불러오지 못했어요: ${error.code}`);
  const names = new Map((members ?? []).map((m) => [m.id as string, m.display_name as string]));
  return data.map(({ created_by, ...rest }) => ({ ...rest, createdByName: names.get(created_by) ?? null }));
}

/** 하단 탭 "살 것" 배지 개수 */
export async function countShoppingItems(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("shopping_items")
    .select("id", { count: "exact", head: true })
    .is("resolution", null);
  return count ?? 0;
}
