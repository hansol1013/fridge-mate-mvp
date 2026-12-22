"use client";

import { useActionState, useState } from "react";
import { BottomCta, InfoBox } from "@/app/components";
import { button, errorText, fieldLabel, input } from "@/app/ui";
import { type NameState, renameHousehold } from "../manage-actions";

// Figma S21-1 가구 이름 고치기 226:2692
export function HouseholdNameForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState<NameState, FormData>(renameHousehold, { value: current });
  const [value, setValue] = useState(current);
  const unchanged = value.trim() === current || !value.trim();

  return (
    <form action={action} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-col gap-8 px-4 pt-2 pb-8">
        <div className="flex flex-col gap-2">
          <label htmlFor="household-name" className={fieldLabel}>가구 이름</label>
          <input
            id="household-name"
            name="name"
            aria-describedby={state.error ? "household-name-error" : undefined}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={30}
            placeholder="예: 우리집"
            className={input}
          />
          {state.error && <span id="household-name-error" role="alert" className={errorText}>{state.error}</span>}
        </div>
        <InfoBox testId="household-name-preview">
          <p className="text-label-s font-medium text-font-gray-700">냉장고 화면에 이렇게 보여요</p>
          <p className="text-tutie-2 font-semibold break-all text-font-gray-900">{value.trim() || "…"} 냉장고</p>
        </InfoBox>
      </div>
      <BottomCta>
        <button type="submit" disabled={pending || unchanged} className={button("primary", "md", "w-full")}>
          {pending ? "저장 중…" : "저장하기"}
        </button>
      </BottomCta>
    </form>
  );
}
