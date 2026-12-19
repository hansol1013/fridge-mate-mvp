"use server";

import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// 레시피 상세 "없는 재료 N개 살 것에 담기" (slices.md S16). 가구는 DB 함수가 로그인한 사람으로 찾는다.

/** 담은 살 것 id 목록 (이미 살 것에 있던 재료는 빠진다). 실패하면 null */
export async function addRecipeMissingToShopping(code: unknown, names: unknown): Promise<string[] | null> {
  if (typeof code !== "string" || !Array.isArray(names) || names.length === 0 || names.length > 20) return null;
  if (!names.every((n) => typeof n === "string")) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_recipe_missing_to_shopping", {
    p_recipe_code: code,
    p_names: names,
  });
  if (error) {
    console.error("addRecipeMissingToShopping failed", { code: error.code, message: error.message });
    return null;
  }
  refresh();
  return (data as string[] | null) ?? [];
}

/** 토스트 "되돌리기": 방금 담은 살 것을 뺀다 */
export async function undoRecipeShopping(ids: unknown): Promise<boolean> {
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) return false;
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_recipe_shopping", { p_ids: ids });
  if (error) console.error("undoRecipeShopping failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}
