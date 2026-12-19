"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { RECIPE_CATEGORIES, type RecipeCategory } from "@/lib/recipe-match";
import type { RecipeListRow } from "@/lib/recipes";
import { Icon, SectionHeader } from "../components";
import { Toast } from "../toast";
import { chip } from "../ui";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

// 요리 화면 위 두 탭 (Figma Segmented tab 4:136) + 분류 버튼 + 레시피 행 (Recipe row 7:183).
// "만들 수 있어요"(/cook)는 S16이다. 지금은 누르면 "곧 만들어요" (2026-12-19 사용자)
export function RecipeBrowser({ recipes }: { recipes: RecipeListRow[] }) {
  const [filter, setFilter] = useState<"전체" | RecipeCategory>("전체");
  const [toast, setToast] = useState(false);
  const close = useCallback(() => setToast(false), []);
  const shown = filter === "전체" ? recipes : recipes.filter((r) => r.category === filter);

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="요리 보기" className="flex">
        <button
          type="button"
          onClick={() => setToast(true)}
          className={`relative flex h-10 flex-1 items-center justify-center text-label-l font-semibold text-font-gray-700 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-border-gray-200 ${focusRing}`}
        >
          만들 수 있어요<span className="sr-only">(준비 중)</span>
        </button>
        <span
          aria-current="page"
          className="relative flex h-10 flex-1 items-center justify-center text-label-l font-semibold text-font-gray-900 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary-800"
        >
          전체 레시피
        </span>
      </nav>

      <div role="group" aria-label="분류" className="flex gap-2 overflow-x-auto">
        {(["전체", ...RECIPE_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)} className={chip(filter === c)}>
            {c}
          </button>
        ))}
      </div>

      <section className="flex flex-col gap-2">
        <SectionHeader title={filter === "전체" ? "전체 레시피" : filter} count={shown.length} />
        <ul data-testid="recipe-list" className="flex flex-col">
          {shown.map((r) => (
            <li key={r.code}>
              <Link
                href={`/recipes/${r.code}`}
                className={`flex min-h-14 items-center gap-3 rounded-8 py-3 active:bg-background-gray-50 ${focusRing}`}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-label-l font-semibold text-font-gray-900">{r.name}</span>
                  <span className="text-body-2 text-font-gray-700">
                    재료 {r.have}/{r.total}
                  </span>
                </span>
                <Icon name="chevron_right" size={20} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {toast && <Toast text="만들 수 있는 요리는 곧 만들어요" onClose={close} />}
    </div>
  );
}
