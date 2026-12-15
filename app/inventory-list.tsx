"use client";

import { use, useState, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { todayKst } from "@/lib/dates";
import { getItemsSnapshot, getServerItemsSnapshot, subscribeItems } from "@/lib/local-items";
import { InventoryView } from "./inventory-view";

// 로그인 전: 이 휴대폰(브라우저 저장소)의 재료 목록 (slices.md S1~S4)
// 쓰기/버리기는 결정할 재료 화면(/decide, S-17)에서 정한다.
export function InventoryList() {
  use(browser("재료는 이 브라우저의 localStorage에만 있다."));

  const items = useSyncExternalStore(subscribeItems, getItemsSnapshot, getServerItemsSnapshot);
  // 오늘(한국 날짜). 화면을 연 날 기준.
  const [today] = useState(() => todayKst());

  return <InventoryView items={items.map((item) => ({ ...item, key: item.local_id }))} today={today} />;
}
