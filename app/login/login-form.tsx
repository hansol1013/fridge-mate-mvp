"use client";

import { useActionState } from "react";
import { type CodeState, type LoginState, sendLoginLink, verifyLoginCode } from "../auth-actions";

export function LoginForm({ linkError, next }: { linkError: boolean; next: string | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLoginLink, {
    status: "idle",
  });

  // ② 메일 보냄: 링크(어느 기기에서든) 또는 숫자 코드(이 화면에)
  if (state.status === "sent") {
    return <SentStep email={state.email} next={state.next} />;
  }

  return (
    <form action={action} noValidate className="flex flex-col gap-3">
      {next && <input type="hidden" name="next" value={next} />}
      {next && (
        <p className="rounded bg-gray-100 px-3 py-2 text-sm">
          로그인하면 초대받은 가구로 돌아가요.
        </p>
      )}
      {/* ④ 링크가 만료되었거나 잘못됨 */}
      {linkError && state.status === "idle" && (
        <p data-testid="link-error" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          링크가 만료되었거나 잘못됐어요. 이메일을 다시 넣어 새 링크를 받아 주세요.
        </p>
      )}
      <label className="flex flex-col gap-1">
        <span className="font-medium">이메일</span>
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={state.status === "error" ? state.email : ""}
          placeholder="you@example.com"
          className="rounded border border-gray-300 px-3 py-2"
        />
        {/* ③ 이메일 형식 오류 (또는 보내기 실패) */}
        {state.status === "error" && (
          <span className="text-sm text-red-600">{state.message}</span>
        )}
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
      >
        {pending ? "보내는 중…" : "로그인 링크 받기"}
      </button>
    </form>
  );
}

function SentStep({ email, next }: { email: string; next: string | null }) {
  const [state, action, pending] = useActionState<CodeState, FormData>(verifyLoginCode, {});
  return (
    <div data-testid="login-sent" className="flex flex-col gap-3 rounded border border-gray-200 p-3">
      <p className="text-lg font-semibold">메일함을 확인하세요</p>
      <p className="text-sm text-gray-600">
        {email}로 로그인 메일을 보냈어요. 메일의 <b>로그인하기</b>를 누르면 그 기기에서 로그인돼요.
        휴대폰에서 눌러도 돼요.
      </p>
      <form action={action} noValidate className="flex flex-col gap-2 border-t border-gray-200 pt-3">
        <input type="hidden" name="email" value={email} />
        {next && <input type="hidden" name="next" value={next} />}
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">이 화면에서 로그인하려면 메일의 숫자 코드를 넣어 주세요</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            className="rounded border border-gray-300 px-3 py-2 tracking-widest"
          />
        </label>
        {state.error && <span className="text-sm text-red-600">{state.error}</span>}
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
        >
          {pending ? "확인하는 중…" : "코드로 로그인"}
        </button>
      </form>
    </div>
  );
}
