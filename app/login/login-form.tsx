"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type CodeState, type LoginState, sendLoginLink, verifyLoginCode } from "../auth-actions";
import { BottomCta, PageIntro } from "@/app/components";
import { button, errorText, fieldLabel, helperText, input, notice, textLink } from "@/app/ui";
import type { LoginError, SocialProvider } from "@/lib/social-login";
import { SocialLogin } from "./social-login";

const ERROR_TEXT: Record<LoginError, string> = {
  link: "링크가 만료되었거나 잘못됐어요. 이메일을 다시 넣어 새 링크를 받아 주세요.",
  cancel: "로그인을 취소했어요. 다시 하거나 이메일로 로그인해 주세요.",
  email: "이메일 정보를 받지 못했어요. 이메일 제공에 동의하거나 아래에서 이메일로 로그인해 주세요.",
  social: "로그인하지 못했어요. 다시 하거나 이메일로 로그인해 주세요.",
};

export function LoginForm({
  error,
  next,
  providers,
  googleExternalUrl,
}: {
  error: LoginError | null;
  next: string | null;
  providers: SocialProvider[]; // Supabase 에서 켜 둔 것만. 비어 있으면 이메일만 보인다
  googleExternalUrl: string | null;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLoginLink, {
    status: "idle",
  });

  // ② 메일 보냄: 링크(어느 기기에서든) 또는 숫자 코드(이 화면에)
  if (state.status === "sent") {
    return <SentStep email={state.email} next={state.next} />;
  }

  const social = providers.length > 0;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-4">
      {/* Figma S5-2 로그인 · 기본: 제목 + 설명 (로고·캐릭터 없음) */}
      {social ? (
        <PageIntro title="로그인하고 가족과 함께해요">비밀번호 없이 바로 로그인할 수 있어요.</PageIntro>
      ) : (
        <PageIntro title="로그인하고 가족과 함께해요">메일로 로그인 링크를 보내 드려요. 비밀번호는 없어요.</PageIntro>
      )}
      {next && (
        <p className={notice("info")}>
          {next.startsWith("/invite/") ? "로그인하면 초대받은 가구로 돌아가요." : "로그인하면 영수증 넣기로 돌아가요."}
        </p>
      )}
      {/* ④ 링크가 만료되었거나 잘못됨 · ⑤ 카카오·구글에서 취소·실패 */}
      {error && state.status === "idle" && (
        <p data-testid={error === "link" ? "link-error" : "social-error"} className={notice("error")}>
          {ERROR_TEXT[error]}
        </p>
      )}
      {social && (
        <>
          <SocialLogin providers={providers} next={next} googleExternalUrl={googleExternalUrl} />
          <div className="flex items-center gap-3 text-body-2 text-font-gray-700">
            <span className="h-px flex-1 bg-border-gray-200" />
            또는 이메일로
            <span className="h-px flex-1 bg-border-gray-200" />
          </div>
        </>
      )}
      </div>
      {/* 이메일은 따로 된 폼: 입력칸에서 Enter 를 눌러도 카카오 버튼이 눌리지 않게 */}
      <form action={action} noValidate className="flex flex-1 flex-col">
      {next && <input type="hidden" name="next" value={next} />}
      <div className="flex flex-col px-4 pt-6 pb-8">
      <label className="flex flex-col gap-1">
        <span className={fieldLabel}>이메일</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={state.status === "error" ? state.email : ""}
          placeholder="you@example.com"
          className={input}
        />
        {/* ③ 이메일 형식 오류 (또는 보내기 실패) */}
        {state.status === "error" && (
          <span className={errorText}>{state.message}</span>
        )}
      </label>
      {/* 어린이 가입 안 받기 + 처리방침 (2026-12-22 사용자) */}
      <p className={`pt-4 ${helperText}`}>
        만 14세 이상만 가입할 수 있어요.{" "}
        <Link href="/privacy" data-testid="privacy-link" className={textLink}>
          개인정보 처리방침
        </Link>
      </p>
      </div>
      <BottomCta>
        <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
          {pending ? "보내는 중…" : "로그인 링크 받기"}
        </button>
      </BottomCta>
      </form>
    </div>
  );
}

function SentStep({ email, next }: { email: string; next: string | null }) {
  const [state, action, pending] = useActionState<CodeState, FormData>(verifyLoginCode, {});
  return (
    <form data-testid="login-sent" action={action} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-4 pb-8">
      {/* Figma S5-2 로그인 · 보냄 */}
      <PageIntro title="메일함을 확인하세요">
        {email}으로 보낸 메일에서 [로그인하기]를 누르면 바로 들어와요.
      </PageIntro>
        <input type="hidden" name="email" value={email} />
        {next && <input type="hidden" name="next" value={next} />}
        <p className="text-body-2 text-font-gray-700">이 화면에서 로그인하려면 메일의 숫자 코드를 넣어 주세요</p>
        <label className="flex flex-col gap-1">
          <span className={fieldLabel}>숫자 코드</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            className={`${input} tracking-widest`}
          />
        </label>
        {state.error && <span className={errorText}>{state.error}</span>}
      </div>
      <BottomCta>
        <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
          {pending ? "확인하는 중…" : "코드로 로그인"}
        </button>
      </BottomCta>
    </form>
  );
}
