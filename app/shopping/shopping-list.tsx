"use client";

import { useCallback, useState } from "react";
import type { ShoppingItem, ShoppingSource } from "@/lib/shopping";
import { SectionHeader } from "../components";
import { Toast } from "../toast";
import { button } from "../ui";

// 살 것 목록 (Figma S-13 Shopping row 7:182). 행마다 이름 · 담긴 이유 · 담은 사람.
// 체크칸 · "빼기" · 하단 "산 재료 N개 남기기"는 S19 기능이다. 지금은 모양만 두고, 누르면 "곧 만들어요" (2026-12-19 사용자)

const SOURCE_LABEL: Record<ShoppingSource, string> = {
  used_up: "다 썼어요",
  search: "검색",
  recipe: "레시피",
};

const SOON = "산 재료 남기기·빼기는 곧 만들어요";

export function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const [toast, setToast] = useState(false);
  const close = useCallback(() => setToast(false), []);
  const soon = () => setToast(true);

  return (
    <div className="flex flex-1 flex-col">
      <section className="flex flex-col gap-2 pb-8">
        <SectionHeader title="살 것" count={items.length} />
        <ul data-testid="shopping-list" className="flex flex-col">
          {items.map((item) => (
            <li key={item.id} className="flex min-h-14 items-center gap-3 py-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={false}
                aria-label={`${item.name} 샀어요`}
                onClick={soon}
                className="h-6 w-6 shrink-0 rounded-4 border-2 border-border-gray-300 bg-background-gray-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-body-1 text-font-gray-900">{item.name}</span>
                <span data-testid="shopping-meta" className="truncate text-body-2 text-font-gray-700">
                  {SOURCE_LABEL[item.source]}
                  {item.createdByName ? ` · ${item.createdByName}` : ""}
                </span>
              </div>
              <button type="button" onClick={soon} className={button("secondary", "sm", "shrink-0 px-4")}>
                빼기
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* 하단 CTA: 고른 것이 없으면 누를 수 없다 (Figma Bottom CTA "0개면 비활성") */}
      <div className="sticky bottom-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom))] -mx-4 mt-auto bg-background-gray-0 px-4 py-3 shadow-level-1">
        <button type="button" disabled className={button("primary", "md", "w-full")}>
          산 재료 0개 남기기
        </button>
      </div>

      {toast && <Toast text={SOON} onClose={close} />}
    </div>
  );
}
