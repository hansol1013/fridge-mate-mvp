"use server";

import { receiptOpen } from "@/lib/receipt-open";
import { createClient } from "@/lib/supabase/server";

// 영수증 창(S24-1)이 열릴 때 무엇을 보여 줄지 확인하고, 동의를 적는다 (slices.md S24).
// first: 동의 전 · ready: 사진 넣기 · day·tries·month: 한도 (app/api/receipt/route.ts 와 같은 뜻)
export type ReceiptState = "login" | "household" | "first" | "ready" | "day" | "tries" | "month" | "failed";

export async function receiptState(): Promise<ReceiptState> {
  if (!receiptOpen()) return "failed";
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return "login";
  const { data, error } = await supabase.rpc("receipt_status");
  if (error) {
    if (error.message.includes("no_household")) return "household";
    console.error("receipt_status failed", { code: error.code });
    return "failed";
  }
  return data.block ?? (data.agreed ? "ready" : "first");
}

export async function agreeReceipt(): Promise<boolean> {
  if (!receiptOpen()) return false;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return false;
  const { error } = await supabase.rpc("agree_receipt");
  if (error) console.error("agree_receipt failed", { code: error.code });
  return !error;
}
