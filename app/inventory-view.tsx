"use client";

import Link from "next/link";
import { useState } from "react";
import { formatShort } from "@/lib/dates";
import {
  type StorageFilter,
  type ViewItem,
  byStorage,
  groupItems,
  sortByExpiry,
} from "@/lib/inventory";
import { STORAGES } from "@/lib/local-items";
import { DecisionGroups, EditLink, type ItemActions } from "./decision-groups";

const FILTERS: StorageFilter[] = ["전체", ...STORAGES];

const chip = (selected: boolean) =>
  `rounded border px-3 py-1 text-sm ${
    selected ? "border-black bg-black text-white" : "border-gray-300"
  }`;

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
        <h2 className="text-lg font-semibold">냉장고에 있어요</h2>
        <p data-testid="empty">아직 남긴 재료가 없어요</p>
        <Link href="/items/new" className="rounded bg-black px-4 py-3 text-center text-white">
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
          <h2 className="text-lg font-semibold">냉장고에 있어요</h2>
          <span data-testid="item-count" className="text-sm text-gray-600">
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
          <p data-testid="filter-empty" className="text-gray-600">
            {filter === "전체" ? "여기에 남은 재료가 없어요" : `${filter}에 남긴 재료가 없어요`}
          </p>
        ) : (
          // ② 재료 있음
          <ul data-testid="fridge-list" className="divide-y rounded border border-gray-200">
            {shown.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2 px-3 py-2">
                <span className="font-medium">{item.name}</span>
                <span className="flex items-center gap-3 text-sm text-gray-600">
                  <span>
                    {item.storage} ·{" "}
                    {item.expires_on ? `${formatShort(item.expires_on)}까지` : "기한 없음"}
                  </span>
                  {editHref && <EditLink href={editHref(item.key)} />}
                </span>
              </li>
            ))}
          </ul>
        )}

        <Link href="/items/new" className="rounded bg-black px-4 py-3 text-center text-white">
          재료 남기기
        </Link>
      </section>
    </div>
  );
}
