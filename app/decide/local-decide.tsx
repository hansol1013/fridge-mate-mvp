"use client";

import { use, useState, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { todayKst } from "@/lib/dates";
import { getItemsSnapshot, getServerItemsSnapshot, subscribeItems } from "@/lib/local-items";
import { DecideView } from "./decide-view";

// 로그인 전: 이 휴대폰의 재료를 치운다 (slices.md S3)
export function LocalDecide() {
  use(browser("재료는 이 브라우저의 localStorage에만 있다."));
  const items = useSyncExternalStore(subscribeItems, getItemsSnapshot, getServerItemsSnapshot);
  const [today] = useState(() => todayKst());
  return <DecideView items={items.map((item) => ({ ...item, key: item.local_id }))} today={today} />;
}
