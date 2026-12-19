"use client";

import { useState } from "react";
import { RECIPE_CATEGORIES, type RecipeCategory } from "@/lib/recipe-match";
import type { RecipeListRow } from "@/lib/recipes";
import { SectionHeader } from "../components";
import { chip } from "../ui";
import { RecipeRows } from "./cook-tabs";

// 전체 레시피 (S14): 분류 버튼 + 레시피 행 (Figma S16 요리 · 전체 레시피 48:2027)
export function RecipeBrowser({ recipes }: { recipes: RecipeListRow[] }) {
  const [filter, setFilter] = useState<"전체" | RecipeCategory>("전체");
  const shown = filter === "전체" ? recipes : recipes.filter((r) => r.category === filter);

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="분류" className="flex gap-2 overflow-x-auto">
        {(["전체", ...RECIPE_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)} className={chip(filter === c)}>
            {c}
          </button>
        ))}
      </div>

      <section className="flex flex-col gap-2">
        <SectionHeader title={filter === "전체" ? "전체 레시피" : filter} count={shown.length} />
        <RecipeRows rows={shown} />
      </section>
    </div>
  );
}
