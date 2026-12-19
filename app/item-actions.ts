"use server";

import { refresh } from "next/cache";
import { thisSunday, todayKst } from "@/lib/dates";
import { parseExpiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES, type Storage } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";

// 로그인 뒤 재료 저장 (slices.md S7). 날짜는 서버에서 한국 시간으로 계산한다.
// 가구(household_id)는 화면에서 받지 않고 서버가 DB에서 찾는다.

async function me() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub ?? null;
  return { supabase, userId };
}

function isStorage(value: unknown): value is Storage {
  return typeof value === "string" && (STORAGES as readonly string[]).includes(value);
}

/**
 * 여러 재료를 한 번에 남긴다 (S1-2 "N개 남기기", slices.md S1·S7).
 * 하나라도 틀리면 아무것도 저장하지 않는다. 성공하면 새 재료 id 목록, 실패하면 null
 */
export async function createItems(input: {
  items: unknown;
  lastStorage: unknown;
}): Promise<string[] | null> {
  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > 50) return null;
  const today = todayKst();
  const rows: { name: string; storage: Storage; expires_on: string | null }[] = [];
  for (const raw of input.items as Record<string, unknown>[]) {
    const name = typeof raw?.name === "string" ? raw.name.trim() : "";
    const expiry = parseExpiry(raw?.expiry);
    if (!name || name.length > 50 || !expiry || !isStorage(raw.storage)) return null;
    rows.push({ name, storage: raw.storage, expires_on: resolveExpiry(expiry, today) });
  }

  const { supabase, userId } = await me();
  if (!userId) return null;
  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return null;

  const { data, error } = await supabase
    .from("items")
    .insert(rows.map((row) => ({ household_id: member.household_id, created_by: userId, ...row })))
    .select("id");
  if (error) {
    console.error("createItems failed", { code: error.code });
    return null;
  }

  // 마지막으로 고른 구분 (다음에 미리 선택)
  if (isStorage(input.lastStorage)) {
    await supabase.from("profiles").update({ last_storage: input.lastStorage }).eq("id", userId);
  }
  refresh();
  return data.map((row) => row.id as string);
}

/** 방금 남긴 재료 되돌리기: 지우기(S12)와 같이 행은 남기고 지운 시각만 적는다 */
export async function undoCreateItems(itemIds: string[]): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId || !Array.isArray(itemIds)) return false;
  let ok = true;
  for (const id of itemIds) {
    const { error } = await supabase.rpc("delete_item", { p_item_id: id });
    if (error) {
      console.error("undoCreateItems failed", { code: error.code });
      ok = false;
    }
  }
  refresh();
  return ok;
}

/**
 * "이번 주에 쓰기" / "버리기" (decisions.md D11 2026-12-15: 정하면 끝).
 * 버리기는 정한 뒤 바로 끝낸 것으로 적어 냉장고에서 뺀다 (기록은 남김).
 */
export async function decideServerItem(itemId: string, decision: "use" | "discard"): Promise<boolean> {
  if (decision !== "use" && decision !== "discard") return false;
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = await supabase.rpc("decide_item", {
    p_item_id: itemId,
    p_decision: decision,
    p_use_by: decision === "use" ? thisSunday(todayKst()) : null,
  });
  if (error) {
    console.error("decideServerItem failed", { code: error.code, message: error.message });
    refresh();
    return false;
  }
  if (decision === "discard") {
    const { error: finishError } = await supabase.rpc("finish_item", { p_item_id: itemId });
    if (finishError) {
      console.error("decideServerItem finish failed", { code: finishError.code, message: finishError.message });
      refresh();
      return false;
    }
  }
  refresh();
  return true;
}

/**
 * 예전 방식으로 "버리기"만 정하고 끝내지 않은 재료를 끝낸다 (2026-12-15 전에 정한 재료).
 * 냉장고 카드의 "버리기" 꼬리표 재료를 고치기 화면에서 치울 때 쓴다.
 */
export async function finishServerItem(itemId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId) return false;
  const { error } = await supabase.rpc("finish_item", { p_item_id: itemId });
  if (error) console.error("finishServerItem failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}

/**
 * "다 썼어요" (재료 시트 S13, slices.md S13, decisions.md D16).
 * 다 쓴 시각 + 살 것 추가 + 기록을 DB 함수 하나로 한 번에 한다. 성공하면 true
 */
export async function markUsedUpServerItem(itemId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId || typeof itemId !== "string") return false;
  const { error } = await supabase.rpc("use_up_item", { p_item_id: itemId });
  if (error) console.error("markUsedUpServerItem failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}

/** "살 것에 담았어요 · 되돌리기": 재료를 냉장고로 돌리고 담긴 살 것을 뺀다 */
export async function undoUsedUpServerItem(itemId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId || typeof itemId !== "string") return false;
  const { error } = await supabase.rpc("undo_use_up_item", { p_item_id: itemId });
  if (error) console.error("undoUsedUpServerItem failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}

/** 재료 시트 "되돌리기": "이번 주에 쓰기"로 정한 결과를 지운다 (다시 결정할 재료가 될 수 있다) */
export async function undecideServerItem(itemId: string): Promise<boolean> {
  const { supabase, userId } = await me();
  if (!userId || typeof itemId !== "string") return false;
  const { error } = await supabase.rpc("undecide_item", { p_item_id: itemId });
  if (error) console.error("undecideServerItem failed", { code: error.code, message: error.message });
  refresh();
  return !error;
}

/**
 * 고른 재료 여러 개를 한 번에 지운다 (S23). 같은 가구 재료만 지워진다(DB 함수가 확인).
 * 성공하면 지운 개수, 실패하면 null
 */
export async function deleteServerItems(itemIds: string[]): Promise<number | null> {
  const { supabase, userId } = await me();
  if (!userId || itemIds.length === 0) return null;
  const { data, error } = await supabase.rpc("delete_items", { p_ids: itemIds });
  if (error) {
    console.error("deleteServerItems failed", { code: error.code });
    return null;
  }
  refresh();
  return typeof data === "number" ? data : itemIds.length;
}
