"use client";

import { useActionState } from "react";
import { type LoginState, sendLoginLink } from "../auth-actions";

export function LoginForm({ linkError, next }: { linkError: boolean; next: string | null }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendLoginLink, {
    status: "idle",
  });

  // ② 메일 보냄
  if (state.status === "sent") {
    return (
      <div data-testid="login-sent" className="flex flex-col gap-2 rounded border border-gray-200 p-3">
        <p className="text-lg font-semibold">메일함을 확인하세요</p>
        <p className="text-sm text-gray-600">
          {state.email}로 로그인 링크를 보냈어요. 이 브라우저에서 링크를 눌러 주세요.
        </p>
      </div>
    );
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
