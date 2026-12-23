"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type WelcomeState, createHousehold } from "../auth-actions";
import { BottomCta, IntroBlock, PageHeader } from "@/app/components";
import { button, errorText, fieldLabel, helperText, input, textLink } from "@/app/ui";

export function WelcomeForm({ next }: { next: string | null }) {
  const [state, action, pending] = useActionState<WelcomeState, FormData>(createHousehold, {
    errors: {},
    displayName: "",
    householdName: "",
  });

  return (
    <form action={action} noValidate className="flex flex-1 flex-col">
      {/* Figma S5-3 첫 설정: 제목은 헤더(뒤로 없음), 그 아래 캐릭터 + 설명 */}
      <PageHeader title="반가워요" />
      {next && <input type="hidden" name="next" value={next} />}
      <div className="flex flex-col gap-6 px-4 pt-2 pb-8">
      <IntroBlock>
        냉장고를 같이 쓸 때 보여 줄 이름을 정해 주세요
      </IntroBlock>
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
      {/* 초대받은 사람이 새 가구를 잘못 만들지 않게 (Figma S5-3 입구 행 43:1323, slices.md S21) */}
      <p data-testid="invite-entry" className={helperText}>
        초대 링크가 있나요?{" "}
        <Link href="/invite" className={textLink}>
          링크로 들어가기
        </Link>
      </p>
      </div>
      <BottomCta>
        <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
          {pending ? "저장 중…" : "시작하기"}
        </button>
      </BottomCta>
    </form>
  );
}
