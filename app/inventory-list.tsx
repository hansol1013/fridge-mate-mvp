"use client";

import Link from "next/link";
import { use, useState, useSyncExternalStore } from "react";
import { browser } from "react-dom";
import { formatShort } from "@/lib/dates";
import { type StorageFilter, byStorage, inFridge, sortByExpiry } from "@/lib/inventory";
import {
  STORAGES,
  getItemsSnapshot,
  getServerItemsSnapshot,
  subscribeItems,
} from "@/lib/local-items";

const FILTERS: StorageFilter[] = ["전체", ...STORAGES];

const chip = (selected: boolean) =>
  `rounded border px-3 py-1 text-sm ${
    selected ? "border-black bg-black text-white" : "border-gray-300"
  }`;

// "냉장고에 있어요" 묶음 (slices.md S2)
export function InventoryList() {
  use(browser("재료는 이 브라우저의 localStorage에만 있다."));

  const items = useSyncExternalStore(subscribeItems, getItemsSnapshot, getServerItemsSnapshot);
  const [filter, setFilter] = useState<StorageFilter>("전체");

  const fridge = inFridge(items);

  // ① 재료 없음
  if (fridge.length === 0) {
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

  const shown = sortByExpiry(byStorage(fridge, filter));

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">냉장고에 있어요</h2>
        <span data-testid="item-count" className="text-sm text-gray-600">
          남긴 재료 {fridge.length}개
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
          {filter}에 남긴 재료가 없어요
        </p>
      ) : (
        // ② 재료 있음
        <ul data-testid="fridge-list" className="divide-y rounded border border-gray-200">
          {shown.map((item) => (
            <li key={item.local_id} className="flex justify-between gap-2 px-3 py-2">
              <span className="font-medium">{item.name}</span>
              <span className="text-sm text-gray-600">
                {item.storage} · {item.expires_on ? `${formatShort(item.expires_on)}까지` : "기한 없음"}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Link href="/items/new" className="rounded bg-black px-4 py-3 text-center text-white">
        재료 남기기
      </Link>
    </section>
  );
}
