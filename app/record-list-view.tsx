"use client";

import { useEffect, useTransition } from "react";
import { recordListView } from "./list-view-actions";

// 로그인한 사람이 재고 목록(/)을 실제로 열었을 때 한 번 기록한다 (slices.md S11).
// 링크 미리 불러오기(prefetch)나 버튼을 눌러 화면이 다시 그려질 때는 기록하지 않는다.
// 화면에는 아무것도 보이지 않는다.
export function RecordListView() {
  const [, startTransition] = useTransition();
  useEffect(() => {
    startTransition(async () => {
      await recordListView();
    });
  }, []);
  return null;
}
