import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { getRecipeList } from "@/lib/recipes";
import { BottomTabBar } from "../bottom-tab-bar";
import { PageHeader } from "../components";
import { helperText, pageMain } from "../ui";
import { CookTabs } from "./cook-tabs";
import { LoadError } from "./load-error";
import { RecipeBrowser } from "./recipe-browser";
import { RecipesGuest } from "./recipes-guest";

// S16 요리 · 전체 레시피 탭 (slices.md S14, Figma 48:2027). 하단 탭 "요리"에서 들어온다.
// 상태: ① 목록 있음 ② 불러오기 실패 ③ 로그인 안 함
export default function RecipesPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="요리" />
      <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-8">
        <CookTabs active="recipes" />
        <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
          <RecipesForAccount />
        </Suspense>
      </div>
      <BottomTabBar active="cook" />
    </main>
  );
}

async function RecipesForAccount() {
  const account = await getAccount();
  if (account.status !== "member") return <RecipesGuest />; // ③

  const recipes = await getRecipeList(account.householdId).catch(() => null);
  if (!recipes) return <LoadError href="/recipes" />; // ②
  return <RecipeBrowser recipes={recipes} />; // ①
}
