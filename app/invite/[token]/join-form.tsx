"use client";

import { useActionState } from "react";
import { type JoinState, joinHousehold } from "./join-actions";
import { button, errorText, fieldLabel, input, sectionTitle } from "@/app/ui";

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
      <p data-testid="join-question" className={sectionTitle}>
        {householdName}에 들어갈까요?
      </p>
      <label className="flex flex-col gap-1">
        <span className={fieldLabel}>내 이름</span>
        <input
          name="displayName"
          defaultValue={state.displayName}
          placeholder="예: 민수"
          className={input}
        />
      </label>
      {state.error && <p className={errorText}>{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className={button("primary")}
      >
        {pending ? "들어가는 중…" : "들어가기"}
      </button>
    </form>
  );
}
