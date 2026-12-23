"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { inviteTokenFrom } from "@/lib/invite-token";
import { createClient } from "@/lib/supabase/server";

// 가구 이름·구성원·내 계정 관리 (slices.md S21, decisions.md D19)
// DB 함수(supabase/migrations/20261219000013_s21_household_manage.sql)가 로그인·같은 가구를 다시 확인한다.

export type NameState = { error?: string; value: string; saved?: number };

function checkName(value: string): string | undefined {
  if (!value) return "이름을 적어 주세요.";
  if (value.length > 30) return "30자까지 적을 수 있어요.";
}

// 가구 이름 고치기 → 우리 집으로
export async function renameHousehold(_prev: NameState, formData: FormData): Promise<NameState> {
  const value = String(formData.get("name") ?? "").trim();
  const error = checkName(value);
  if (error) return { error, value };

  const supabase = await createClient();
  const { error: dbError } = await supabase.rpc("rename_household", { p_name: value });
  if (dbError) {
    console.error("renameHousehold failed", { code: dbError.code });
    return { error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요.", value };
  }
  refresh();
  redirect("/household");
}

// 내 이름 고치기 (profiles: 본인만 바꾼다)
export async function renameMe(_prev: NameState, formData: FormData): Promise<NameState> {
  const value = String(formData.get("name") ?? "").trim();
  const error = checkName(value);
  if (error) return { error, value };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");

  const { error: dbError } = await supabase
    .from("profiles")
    .update({ display_name: value })
    .eq("id", userId);
  if (dbError) {
    console.error("renameMe failed", { code: dbError.code });
    return { error: "저장하지 못했어요. 잠시 뒤 다시 해 주세요.", value };
  }
  refresh();
  return { value, saved: Date.now() };
}

// 구성원 내보내기 (그 사람이 남긴 재료도 지워진다)
export async function removeMember(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_household_member", { p_user: userId });
  if (error) {
    console.error("removeMember failed", { code: error.code });
    refresh(); // 가족이 먼저 바꿨을 수 있으니 기억해 둔 화면도 새로 읽는다
    return false;
  }
  refresh();
  return true;
}

// 가구에서 나가기 → 새 가구 만들기로. 실패하면 이유를 돌려준다
export async function leaveHousehold(): Promise<"last_member" | "error"> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_household");
  if (error) {
    console.error("leaveHousehold failed", { code: error.code });
    return error.message.includes("last_member") ? "last_member" : "error";
  }
  refresh();
  redirect("/welcome");
}

// 회원 탈퇴: 로그인 계정과 내가 남긴 재료·기록을 지우고 로그아웃 → 첫 화면
export async function deleteAccount(): Promise<"error"> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("deleteAccount failed", { code: error.code });
    return "error";
  }
  // 계정이 지워졌으니 이 휴대폰의 로그인 쿠키도 지운다
  await supabase.auth.signOut({ scope: "local" });
  refresh();
  redirect("/");
}

export type InviteLinkState = { error?: string; value: string };

// 붙여 넣은 초대 링크에서 토큰을 꺼내 초대 화면(S9)으로
export async function openInviteLink(_prev: InviteLinkState, formData: FormData): Promise<InviteLinkState> {
  const value = String(formData.get("link") ?? "").trim();
  const token = inviteTokenFrom(value);
  if (!token) return { error: "초대 링크를 다시 확인해 주세요.", value };
  redirect(`/invite/${token}`);
}
