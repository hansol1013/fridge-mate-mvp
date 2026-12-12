"use client";

import { useActionState } from "react";
import { type WelcomeState, createHousehold } from "../auth-actions";
import { button, errorText, fieldLabel, input } from "@/app/ui";

export function WelcomeForm() {
  const [state, action, pending] = useActionState<WelcomeState, FormData>(createHousehold, {
    errors: {},
    displayName: "",
    householdName: "",
  });

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className={fieldLabel}>내 이름</span>
        <input
          name="displayName"
          defaultValue={state.displayName}
          placeholder="예: 지은"
          className={input}
        />
        {state.errors.displayName && (
          <span className={errorText}>{state.errors.displayName}</span>
        )}
      </label>
      <label className="flex flex-col gap-1">
        <span className={fieldLabel}>가구 이름</span>
        <input
          name="householdName"
          defaultValue={state.householdName}
          placeholder="예: 우리집"
          className={input}
        />
        {state.errors.householdName && (
          <span className={errorText}>{state.errors.householdName}</span>
        )}
      </label>
      {state.errors.form && <p className={errorText}>{state.errors.form}</p>}
      <button
        type="submit"
        disabled={pending}
        className={button("primary")}
      >
        {pending ? "저장하는 중…" : "시작하기"}
      </button>
    </form>
  );
}
