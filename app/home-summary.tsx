"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import { readItems } from "@/lib/local-items";

// 브라우저 저장소에 있는 재료 개수 (S1 임시 화면). 재고 목록은 S2에서 만든다.
export function HomeSummary() {
  use(browser("재료는 이 브라우저의 localStorage에만 있다."));
  const [count] = useState(() => readItems().length);

  return (
    <p data-testid="item-count" className="text-lg">
      남긴 재료 {count}개
    </p>
  );
}
