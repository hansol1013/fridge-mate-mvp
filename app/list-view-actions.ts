"use server";

import { createClient } from "@/lib/supabase/server";

// 목록을 연 날 기록 (slices.md S11, decisions.md D14)
// 가구와 날짜(한국 날짜)는 화면에서 받지 않고 DB 함수가 정한다. 하루에 여러 번 불러도 한 번만 남는다.
// 화면에는 아무것도 바꾸지 않으므로 refresh() 하지 않는다. 실패해도 사용자에게 알리지 않는다.
export async function recordListView(): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return;
  const { error } = await supabase.rpc("record_list_view");
  if (error) console.error("recordListView failed", { code: error.code, message: error.message });
}
