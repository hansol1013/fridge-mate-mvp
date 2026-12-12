"use server";

import { refresh } from "next/cache";
import { thisSunday, todayKst } from "@/lib/dates";
import { parseExpiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES, type Storage } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";

// 로그인 뒤 재료 저장 (slices.md S7). 날짜는 서버에서 한국 시간으로 계산한다.
// 가구(household_id)는 화면에서 받지 않고 서버가 DB에서 찾는다.

export type SavedItem = { name: string; storage: Storage; expires_on: string | null };

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;
  return { supabase, userId };
}

/** 재료 남기기. 실패하면 null */
export async function createItem(input: {
  name: unknown;
  storage: unknown;
  expiry: unknown;
}): Promise<SavedItem | null> {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const storage = input.storage;
  const expiry = parseExpiry(input.expiry);
  if (!name || name.length > 50 || !expiry) return null;
  if (typeof storage !== "string" || !(STORAGES as readonly string[]).includes(storage)) return null;

  const { supabase, userId } = await me();
  if (!userId) return null;
  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return null;

  const saved: SavedItem = {
    name,
    storage: storage as Storage,
    expires_on: resolveExpiry(expiry, todayKst()),
  };
  const { error } = await supabase.from("items").insert({
    household_id: member.household_id,
    created_by: userId,
    ...saved,
  });
  if (error) {
    console.error("createItem failed", { code: error.code });
    return null;
  }

  // 마지막으로 고른 구분 (다음에 미리 선택)
  await supabase.from("profiles").update({ last_storage: saved.storage }).eq("id", userId);
  refresh();
  return saved;
}

/** "이번 주에 쓰기" / "버리기" */
export async function decideServerItem(itemId: string, decision: "use" | "discard"): Promise<boolean> {
  if (decision !== "use" && decision !== "discard") return false;
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = await supabase.rpc("decide_item", {
    p_item_id: itemId,
    p_decision: decision,
    p_use_by: decision === "use" ? thisSunday(todayKst()) : null,
  });
  if (error) console.error("decideServerItem failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}

/** "꺼냈어요" / "버렸어요" */
export async function finishServerItem(itemId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = await supabase.rpc("finish_item", { p_item_id: itemId });
  if (error) console.error("finishServerItem failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}
