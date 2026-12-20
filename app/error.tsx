"use client";

import { useEffect } from "react";
import { EmptyState, PageHeader } from "./components";
import { button, pageMain } from "./ui";

// 화면을 불러오다 실패했을 때 (모든 화면 공통, Next.js error.tsx).
// 요리 화면의 "불러오지 못했어요"(LoadError)와 같은 모양. [가정] 문구, Figma 없음
export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={pageMain}>
      <PageHeader title="냉장고 메이트" />
      <EmptyState
        testId="load-error"
        face="soon"
        title="불러오지 못했어요"
        description="잠시 뒤 다시 시도해 주세요"
        action={
          // 디자인 07 Empty state: 버튼 tonal md 1개
          <button type="button" onClick={() => retry()} className={button("tonal", "md")}>
            다시 시도
          </button>
        }
      />
    </main>
  );
}
