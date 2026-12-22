"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type JoinState = { error?: string; displayName: string };

// 이름 저장 + 가구에 들어가기 (DB 함수 join_household 로 한 번에, slices.md S9)
export async function joinHousehold(token: string, _prev: JoinState, formData: FormData): Promise<JoinState> {
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!displayName) return { error: "내 이름을 적어 주세요.", displayName };
  if (displayName.length > 30) return { error: "30자까지 적을 수 있어요.", displayName };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect(`/login?next=/invite/${encodeURIComponent(token)}`);

  const { error } = await supabase.rpc("join_household", {
    p_token: token,
    p_display_name: displayName,
  });
  if (error) {
    console.error("joinHousehold failed", { code: error.code, message: error.message });
    if (error.message.includes("already_in_household")) {
      return { error: "이미 다른 가구에 들어가 있어요.", displayName };
    }
    if (error.message.includes("invalid_invite")) {
      return { error: "링크가 만료됐거나 없는 링크예요.", displayName };
    }
    return { error: "들어가지 못했어요. 잠시 뒤 다시 해 주세요.", displayName };
  }
  refresh();
  redirect("/");
}

// 혼자 쓰던 가구에서 초대받은 가구로 옮기기 (DB 함수 move_to_household 로 한 번에). 실패하면 이유를 돌려준다
export async function moveHousehold(token: string, keepItems: boolean): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect(`/login?next=/invite/${encodeURIComponent(token)}`);

  const { error } = await supabase.rpc("move_to_household", {
    p_token: token,
    p_keep_items: keepItems === true,
  });
  if (error) {
    console.error("moveHousehold failed", { code: error.code, message: error.message });
    if (error.message.includes("invalid_invite")) return "링크가 만료됐거나 없는 링크예요.";
    if (error.message.includes("not_alone")) {
      return "함께 쓰는 사람이 있어 옮길 수 없어요. 내 정보·계정에서 먼저 가구에서 나가 주세요.";
    }
    return "옮기지 못했어요. 잠시 뒤 다시 해 주세요.";
  }
  refresh();
  redirect("/");
}
