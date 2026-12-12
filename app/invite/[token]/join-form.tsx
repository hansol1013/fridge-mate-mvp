"use client";

import { useActionState } from "react";
import { type JoinState, joinHousehold } from "./join-actions";

// ② "우리집에 들어갈까요?" + 내 이름 + 들어가기
export function JoinForm({
  token,
  householdName,
  defaultName,
}: {
  token: string;
  householdName: string;
  defaultName: string;
}) {
  const [state, action, pending] = useActionState<JoinState, FormData>(
    joinHousehold.bind(null, token),
    { displayName: defaultName },
  );

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <p data-testid="join-question" className="text-lg font-semibold">
        {householdName}에 들어갈까요?
      </p>
      <label className="flex flex-col gap-1">
        <span className="font-medium">내 이름</span>
        <input
          name="displayName"
          defaultValue={state.displayName}
          placeholder="예: 민수"
          className="rounded border border-gray-300 px-3 py-2"
        />
      </label>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
      >
        {pending ? "들어가는 중…" : "들어가기"}
      </button>
    </form>
  );
}
