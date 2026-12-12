"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string; email: string };

// 이메일 로그인 링크 보내기 (decisions.md D2)
export async function sendLoginLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "이메일 형식을 확인해 주세요.", email };
  }

  const origin = (await headers()).get("origin");
  // 초대 링크에서 왔으면 로그인 뒤 그 주소로 돌아온다 (S9)
  const next = safeNextPath(formData.get("next"));
  const callback = new URL("/auth/callback", origin ?? "http://localhost:3000");
  if (next) callback.searchParams.set("next", next);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: callback.toString() },
  });
  if (error) {
    // 실패 이유를 서버 기록(Vercel Logs)에 남긴다. 이메일 주소는 남기지 않는다.
    console.error("sendLoginLink failed", { code: error.code, status: error.status });
    const rateLimited = error.code === "over_email_send_rate_limit" || error.status === 429;
    return {
      status: "error",
      message: rateLimited
        ? "메일을 너무 자주 요청했어요. 1시간쯤 뒤에 다시 해 주세요."
        : "메일을 보내지 못했어요. 잠시 뒤 다시 해 주세요.",
      email,
    };
  }
  return { status: "sent", email };
}

export type WelcomeState = {
  errors: { displayName?: string; householdName?: string; form?: string };
  displayName: string;
  householdName: string;
};

// 이름 저장 + 가구 만들기 + 나를 구성원으로 (DB 함수 create_household 로 한 번에)
export async function createHousehold(
  _prev: WelcomeState,
  formData: FormData,
): Promise<WelcomeState> {
  const displayName = String(formData.get("displayName") ?? "").trim();
  const householdName = String(formData.get("householdName") ?? "").trim();
  const errors: WelcomeState["errors"] = {};
  if (!displayName) errors.displayName = "내 이름을 적어 주세요.";
  if (!householdName) errors.householdName = "가구 이름을 적어 주세요.";
  if (displayName.length > 30) errors.displayName = "30자까지 적을 수 있어요.";
  if (householdName.length > 30) errors.householdName = "30자까지 적을 수 있어요.";
  if (errors.displayName || errors.householdName) return { errors, displayName, householdName };

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login");

  const { error } = await supabase.rpc("create_household", {
    p_display_name: displayName,
    p_household_name: householdName,
  });
  if (error && !error.message.includes("already_in_household")) {
    return {
      errors: { form: "저장하지 못했어요. 잠시 뒤 다시 해 주세요." },
      displayName,
      householdName,
    };
  }
  refresh();
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  refresh();
  redirect("/");
}
