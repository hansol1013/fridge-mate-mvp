"use client";

import { useActionState } from "react";
import { type CodeState, type LoginState, sendLoginLink, verifyLoginCode } from "../auth-actions";
import { BottomCta, IntroBlock } from "@/app/components";
import { button, errorText, fieldLabel, input, notice } from "@/app/ui";

export function LoginForm({ linkError, next }: { linkError: boolean; next: string | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLoginLink, {
    status: "idle",
  });

  // ② 메일 보냄: 링크(어느 기기에서든) 또는 숫자 코드(이 화면에)
  if (state.status === "sent") {
    return <SentStep email={state.email} next={state.next} />;
  }

  return (
    <form action={action} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-4 pb-8">
      {/* Figma S-02 로그인 · 기본: 캐릭터 + 제목 */}
      <IntroBlock title="이메일로 로그인해요">메일로 로그인 링크를 보내 드려요. 비밀번호는 없어요.</IntroBlock>
      {next && <input type="hidden" name="next" value={next} />}
      {next && (
        <p className={notice("info")}>
          로그인하면 초대받은 가구로 돌아가요.
        </p>
      )}
      {/* ④ 링크가 만료되었거나 잘못됨 */}
      {linkError && state.status === "idle" && (
        <p data-testid="link-error" className={notice("error")}>
          링크가 만료되었거나 잘못됐어요. 이메일을 다시 넣어 새 링크를 받아 주세요.
        </p>
      )}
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
      </div>
      <BottomCta>
        <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
          {pending ? "보내는 중…" : "로그인 링크 받기"}
        </button>
      </BottomCta>
    </form>
  );
}

function SentStep({ email, next }: { email: string; next: string | null }) {
  const [state, action, pending] = useActionState<CodeState, FormData>(verifyLoginCode, {});
  return (
    <form data-testid="login-sent" action={action} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-4 pb-8">
      {/* Figma S-02 로그인 · 보냄 */}
      <IntroBlock title="메일함을 확인하세요">
        {email}로 로그인 메일을 보냈어요. 메일의 <b>로그인하기</b>를 누르면 그 기기에서 로그인돼요.
        휴대폰에서 눌러도 돼요.
      </IntroBlock>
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
