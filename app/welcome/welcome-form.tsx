"use client";

import { useActionState } from "react";
import { type WelcomeState, createHousehold } from "../auth-actions";

export function WelcomeForm() {
  const [state, action, pending] = useActionState<WelcomeState, FormData>(createHousehold, {
    errors: {},
    displayName: "",
    householdName: "",
  });

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="font-medium">내 이름</span>
        <input
          name="displayName"
          defaultValue={state.displayName}
          placeholder="예: 지은"
          className="rounded border border-gray-300 px-3 py-2"
        />
        {state.errors.displayName && (
          <span className="text-sm text-red-600">{state.errors.displayName}</span>
        )}
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium">가구 이름</span>
        <input
          name="householdName"
          defaultValue={state.householdName}
          placeholder="예: 우리집"
          className="rounded border border-gray-300 px-3 py-2"
        />
        {state.errors.householdName && (
          <span className="text-sm text-red-600">{state.errors.householdName}</span>
        )}
      </label>
      {state.errors.form && <p className="text-sm text-red-600">{state.errors.form}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
      >
        {pending ? "저장하는 중…" : "시작하기"}
      </button>
    </form>
  );
}
