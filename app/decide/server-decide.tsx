"use client";

import type { ViewItem } from "@/lib/inventory";
import { decideServerItem, markUsedUpServerItem } from "../item-actions";
import { DecideView } from "./decide-view";

// 로그인 뒤: 서버에 저장한다 (slices.md S7).
// [가정] 서버에서 정한 것을 되돌리는 기능은 DB 함수가 없어 아직 없다 (토스트에 "되돌리기" 없음).
export function ServerDecide({ items, today, myName }: { items: ViewItem[]; today: string; myName: string }) {
  return (
    <DecideView
      items={items}
      today={today}
      myName={myName}
      onDecide={(key, decision) => decideServerItem(key, decision)}
      onUsedUp={(key) => markUsedUpServerItem(key)}
    />
  );
}
