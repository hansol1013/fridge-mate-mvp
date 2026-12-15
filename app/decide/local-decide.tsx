"use client";

import { use, useState, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { thisSunday, todayKst } from "@/lib/dates";
import {
  decideItem,
  getItemsSnapshot,
  getServerItemsSnapshot,
  subscribeItems,
  undecideItem,
} from "@/lib/local-items";
import { DecideView } from "./decide-view";

// 로그인 전: 이 휴대폰의 재료로 정한다 (slices.md S3)
export function LocalDecide() {
  use(browser("재료는 이 브라우저의 localStorage에만 있다."));
  const items = useSyncExternalStore(subscribeItems, getItemsSnapshot, getServerItemsSnapshot);
  const [today] = useState(() => todayKst());
  return (
    <DecideView
      items={items.map((item) => ({ ...item, key: item.local_id }))}
      today={today}
      onDecide={(key, decision) => {
        decideItem(key, decision, decision === "use" ? thisSunday(today) : null);
        return true;
      }}
      onUndo={(key) => undecideItem(key)}
    />
  );
}
