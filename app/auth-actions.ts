"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { afterLoginPath } from "@/lib/after-login";
import { safeNextPath } from "@/lib/next-path";
import { isSocialProvider, loginErrorPath } from "@/lib/social-login";
import { createClient } from "@/lib/supabase/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type LoginState =
  | { status: "idle" }
  | { status: "sent"; email: string; next: string | null }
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
  // 메일 템플릿이 이 주소 뒤에 "&token_hash=…" 를 붙이므로 물음표(?) 뒤 값이 늘 하나는 있어야 한다
  callback.searchParams.set("via", "email");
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
  return { status: "sent", email, next };
}

// 카카오·구글 로그인 화면으로 보낸다 (decisions.md D2). 마치면 /auth/callback 으로 돌아온다.
export async function startSocialLogin(formData: FormData): Promise<void> {
  const provider = formData.get("provider");
  const next = safeNextPath(formData.get("next"));
  if (!isSocialProvider(provider)) redirect(loginErrorPath("social", next));

  const origin = (await headers()).get("origin");
  const callback = new URL("/auth/callback", origin ?? "http://localhost:3000");
  callback.searchParams.set("via", provider);
  if (next) callback.searchParams.set("next", next);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) {
    console.error("startSocialLogin failed", { provider, code: error?.code, status: error?.status });
    redirect(loginErrorPath("social", next));
  }
  redirect(data.url);
}

export type CodeState = { error?: string };

// 메일의 숫자 코드로 로그인 (로그인을 요청한 이 화면에서). 성공하면 갈 곳으로 보낸다.
export async function verifyLoginCode(_prev: CodeState, formData: FormData): Promise<CodeState> {
  const email = String(formData.get("email") ?? "").trim();
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6,10}$/.test(code)) return { error: "메일에 있는 숫자 코드를 넣어 주세요." };
  if (!EMAIL_RE.test(email)) return { error: "처음부터 다시 해 주세요." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
  if (error) {
    console.error("verifyLoginCode failed", { code: error.code, status: error.status });
    return { error: "코드가 맞지 않거나 만료됐어요. 가장 최근 메일의 코드를 넣어 주세요." };
  }
  const path = await afterLoginPath(supabase, formData.get("next"));
  refresh();
  redirect(path);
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
  redirect(safeNextPath(formData.get("next")) ?? "/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  refresh();
  redirect("/");
}
