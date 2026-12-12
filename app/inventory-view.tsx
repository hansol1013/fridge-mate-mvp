"use client";

import Link from "next/link";
import { useState } from "react";
import { formatShort } from "@/lib/dates";
import { itemEmoji } from "@/lib/item-emoji";
import {
  type StorageFilter,
  type ViewItem,
  byStorage,
  groupItems,
  sortByExpiry,
} from "@/lib/inventory";
import { STORAGES } from "@/lib/local-items";
import { DecisionGroups, EditLink, type ItemActions } from "./decision-groups";
import { badge, button, card, chip, sectionTitle } from "./ui";

const FILTERS: StorageFilter[] = ["전체", ...STORAGES];

// 재고 목록 화면: 결정이 필요해요 → 할 일 → 냉장고에 있어요 (decisions.md D12)
// 휴대폰 재료(로그인 전)와 서버 재료(로그인 후)가 같은 화면을 쓴다.
export function InventoryView({
  items,
  today,
  actions,
  editHref,
}: {
  items: ViewItem[];
  today: string;
  actions?: ItemActions;
  // 로그인 뒤에만: 재료마다 "고치기" 링크 (S12)
  editHref?: (key: string) => string;
}) {
  const [filter, setFilter] = useState<StorageFilter>("전체");

  const { decide, todo, fridge } = groupItems(items, today);
  const total = decide.length + todo.length + fridge.length;

  // ① 재료 없음
  if (total === 0) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className={sectionTitle}>냉장고에 있어요</h2>
        <p data-testid="empty" className="text-body-1 text-font-gray-700">아직 남긴 재료가 없어요</p>
        <Link href="/items/new" className={button("primary", "md", "w-full")}>
          재료 남기기
        </Link>
      </section>
    );
  }

  // 구분 버튼은 "냉장고에 있어요" 묶음에만 적용한다.
  const shown = sortByExpiry(byStorage(fridge, filter));

  return (
    <div className="flex flex-col gap-6">
      <DecisionGroups decide={decide} todo={todo} today={today} actions={actions} editHref={editHref} />

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className={sectionTitle}>냉장고에 있어요</h2>
          <span data-testid="item-count" className="text-body-2 text-font-gray-700">
            남긴 재료 {total}개
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={chip(filter === f)}
            >
              {f}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          // ③ 고른 구분에 재료 없음
          <p data-testid="filter-empty" className="text-body-2 text-font-gray-700">
            {filter === "전체" ? "여기에 남은 재료가 없어요" : `${filter}에 남긴 재료가 없어요`}
          </p>
        ) : (
          // ② 재료 있음
          <ul data-testid="fridge-list" className="grid grid-cols-3 gap-2">
            {shown.map((item) => (
              <li key={item.key} className={`flex flex-col items-center gap-1 px-2 pt-3 pb-3 text-center ${card}`}>
                <span
                  aria-hidden
                  className="flex h-12 w-12 items-center justify-center rounded-24 bg-background-gray-50 text-tutie-1"
                >
                  {itemEmoji(item.name, item.storage)}
                </span>
                <span className="mt-1 w-full truncate text-body-2 font-semibold text-font-gray-900">{item.name}</span>
                <span className={badge}>{item.storage}</span>
                <span className="text-caption-1 text-font-gray-700">
                  {item.expires_on ? `${formatShort(item.expires_on)}까지` : "기한 없음"}
                </span>
                {editHref && <EditLink href={editHref(item.key)} />}
              </li>
            ))}
          </ul>
        )}

        <Link href="/items/new" className={button("primary", "md", "w-full")}>
          재료 남기기
        </Link>
      </section>
    </div>
  );
}
