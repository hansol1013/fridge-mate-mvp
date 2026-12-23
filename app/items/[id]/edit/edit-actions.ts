"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { todayKst } from "@/lib/dates";
import { parseExpiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";

// 재료 고치기·지우기 (slices.md S12, decisions.md D8)
// 같은 가구인지 확인하고 item_events 에 기록하는 일은 DB 함수가 한 번에 한다.

/** 고치기. 성공하면 / 로 간다. 실패하면 false */
export async function editItem(
  itemId: string,
  input: { name: unknown; storage: unknown; expiry: unknown },
): Promise<false> {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const expiry = parseExpiry(input.expiry);
  const storage = input.storage;
  if (!name || name.length > 50 || !expiry) return false;
  if (typeof storage !== "string" || !(STORAGES as readonly string[]).includes(storage)) return false;

  const supabase = await createClient();
  const { error } = await supabase.rpc("edit_item", {
    p_item_id: itemId,
    p_name: name,
    p_storage: storage,
    p_expires_on: resolveExpiry(expiry, todayKst()),
  });
  if (error) {
    console.error("editItem failed", { code: error.code, message: error.message });
    refresh(); // 가족이 먼저 바꿨을 수 있으니 기억해 둔 화면도 새로 읽는다
    return false;
  }
  refresh();
  redirect("/");
}

/** 지우기 (행은 남기고 지운 시각만 적는다). 성공하면 / 로 간다. 실패하면 false */
export async function deleteItem(itemId: string): Promise<false> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_item", { p_item_id: itemId });
  if (error) {
    console.error("deleteItem failed", { code: error.code, message: error.message });
    refresh(); // 가족이 먼저 바꿨을 수 있으니 기억해 둔 화면도 새로 읽는다
    return false;
  }
  refresh();
  redirect("/");
}
