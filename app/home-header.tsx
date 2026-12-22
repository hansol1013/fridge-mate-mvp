"use client";

import { useSyncExternalStore } from "react";
import { getSelectMode, getServerSelectMode, setSelecting, subscribeSelectMode } from "@/lib/select-mode";
import { PageHeader, SearchLink } from "./components";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

// 냉장고 헤더 (Figma S23 입구 145:2623 · 고르는 중 145:2648)
//  - 평소: "우리집 냉장고" + 오른쪽 [여러 개 지우기] (재료가 있을 때만)
//  - 고르는 중: "지울 재료 고르기" + 오른쪽 [취소]
//  2026-12-20 사용자: "고르기"만으로는 지우는 기능인지 몰라서 이름을 바꿨다 (처음 본 사람 테스트)
export function HomeHeader({ title }: { title: string }) {
  const mode = useSyncExternalStore(subscribeSelectMode, getSelectMode, getServerSelectMode);

  const toggle = mode.available ? (
    <button
      type="button"
      data-testid="select-toggle"
      onClick={() => setSelecting(!mode.on)}
      className={`${mode.on ? "-mr-2" : ""} flex h-11 shrink-0 items-center px-2 text-label-l font-semibold text-primary-800 ${focusRing}`}
    >
      {mode.on ? "취소" : "여러 개 지우기"}
    </button>
  ) : undefined;

  // 검색 아이콘(S18)은 고르는 중에는 숨긴다
  const right = (
    <>
      {toggle}
      {!mode.on && <SearchLink />}
    </>
  );

  return <PageHeader title={mode.on ? "지울 재료 고르기" : title} right={right} />;
}
