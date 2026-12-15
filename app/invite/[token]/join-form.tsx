"use client";

import { useActionState } from "react";
import { type JoinState, joinHousehold } from "./join-actions";
import { BottomCta, IntroBlock } from "@/app/components";
import { button, errorText, fieldLabel, input } from "@/app/ui";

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
    <form action={action} noValidate className="flex flex-1 flex-col">
      <div data-testid="join-question" className="flex flex-col gap-6 px-4 pt-4 pb-8">
      <IntroBlock title={`${householdName}에 들어갈까요?`}>
        함께 쓰자는 초대를 받았어요. 들어가면 같은 냉장고를 같이 봐요.
      </IntroBlock>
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
      </div>
      <BottomCta>
        <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
          {pending ? "들어가는 중…" : "들어가기"}
        </button>
      </BottomCta>
    </form>
  );
}
