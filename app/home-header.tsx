"use client";

import { useSyncExternalStore } from "react";
import { getSelectMode, getServerSelectMode, setSelecting, subscribeSelectMode } from "@/lib/select-mode";
import { PageHeader } from "./components";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

// 냉장고 헤더 (Figma S23 입구 145:2623 · 고르는 중 145:2648)
//  - 평소: "우리집 냉장고" + 오른쪽 [고르기] (재료가 있을 때만)
//  - 고르는 중: "재료 고르기" + 오른쪽 [취소]
export function HomeHeader({ title }: { title: string }) {
  const mode = useSyncExternalStore(subscribeSelectMode, getSelectMode, getServerSelectMode);

  const right = mode.available ? (
    <button
      type="button"
      data-testid="select-toggle"
      onClick={() => setSelecting(!mode.on)}
      className={`-mr-2 flex h-11 items-center px-2 text-label-l font-semibold text-primary-800 ${focusRing}`}
    >
      {mode.on ? "취소" : "고르기"}
    </button>
  ) : undefined;

  return <PageHeader title={mode.on ? "재료 고르기" : title} right={right} />;
}
