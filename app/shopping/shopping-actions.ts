"use server";

import { refresh } from "next/cache";
import { todayKst } from "@/lib/dates";
import { parseExpiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";

// 살 것 (slices.md S18·S19). 가구와 권한은 DB 함수가 로그인한 사람으로 확인한다.

async function call(fn: string, args: Record<string, unknown>) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) console.error(`${fn} failed`, { code: error.code, message: error.message });
  return { data, error };
}

/** 검색에서 "살 것에 담기" (S18). added: 새 살 것 id, exists: 이미 살 것에 있음 */
export async function addSearchToShopping(
  name: unknown,
): Promise<{ status: "added"; id: string } | { status: "exists" } | { status: "failed" }> {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 50) return { status: "failed" };
  const { data, error } = await call("add_search_to_shopping", { p_name: name.trim() });
  if (error) return { status: "failed" };
  refresh();
  return typeof data === "string" ? { status: "added", id: data } : { status: "exists" };
}

export async function undoSearchShopping(id: string): Promise<boolean> {
  const { error } = await call("undo_search_shopping", { p_id: id });
  refresh();
  return !error;
}

/**
 * "산 재료 N개 남기기" 저장 (S19). 재료 만들기와 살 것 처리를 DB 함수 하나로 한 번에 한다.
 * gone: 가족이 먼저 사거나 뺀 것이 섞여 있어 아무것도 저장하지 않았다.
 * 여기서는 refresh() 하지 않는다. 지금 화면(산 재료 정하기)이 비어 버리므로 화면이 살 것으로 옮긴 뒤 새로 읽는다.
 */
export async function buyShoppingItems(
  items: unknown,
): Promise<{ status: "saved"; ids: string[] } | { status: "gone" } | { status: "failed" }> {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) return { status: "failed" };
  const today = todayKst();
  const rows: { id: string; storage: string; expires_on: string | null }[] = [];
  for (const raw of items as Record<string, unknown>[]) {
    const expiry = parseExpiry(raw?.expiry);
    if (typeof raw?.id !== "string" || !expiry || !(STORAGES as readonly unknown[]).includes(raw.storage)) {
      return { status: "failed" };
    }
    rows.push({ id: raw.id, storage: raw.storage as string, expires_on: resolveExpiry(expiry, today) });
  }
  const { data, error } = await call("buy_shopping_items", { p_items: rows });
  if (error) return { status: error.message.includes("not_open") ? "gone" : "failed" };
  return { status: "saved", ids: data as string[] };
}

export async function undoBuyShoppingItems(itemIds: string[], shoppingIds: string[]): Promise<boolean> {
  const { error } = await call("undo_buy_shopping_items", { p_item_ids: itemIds, p_shopping_ids: shoppingIds });
  refresh();
  return !error;
}

/** "빼기" (S19) */
export async function skipShoppingItem(id: string): Promise<boolean> {
  const { error } = await call("skip_shopping_item", { p_id: id });
  refresh();
  return !error;
}

export async function undoSkipShoppingItem(id: string): Promise<boolean> {
  const { error } = await call("undo_skip_shopping_item", { p_id: id });
  refresh();
  return !error;
}
