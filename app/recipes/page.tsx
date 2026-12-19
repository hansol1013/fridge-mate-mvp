import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { getRecipeList } from "@/lib/recipes";
import { BottomTabBar } from "../bottom-tab-bar";
import { EmptyState, PageHeader } from "../components";
import { button, helperText, pageMain } from "../ui";
import { RecipeBrowser } from "./recipe-browser";
import { LoadError } from "./load-error";

// S16 요리 · 전체 레시피 탭 (slices.md S14, Figma 48:2027). 하단 탭 "요리"에서 들어온다.
// 상태: ① 목록 있음 ② 불러오기 실패 ③ 로그인 안 함
export default function RecipesPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="요리" />
      <div className="flex flex-1 flex-col px-4 pt-2 pb-8">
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

  // ③ 로그인 안 함 (Figma 없음, 2026-12-19 사용자: 살 것과 같은 캐릭터 + 로그인 버튼)
  if (account.status !== "member") {
    return (
      <EmptyState
        testId="recipes-guest"
        face="recommend"
        title="로그인하면 쓸 수 있어요"
        description="냉장고 재료로 만들 수 있는 요리를 볼 수 있어요"
        action={
          <Link href="/login" className={button("primary", "md")}>
            로그인
          </Link>
        }
      />
    );
  }

  const recipes = await getRecipeList(account.householdId).catch(() => null);
  if (!recipes) return <LoadError href="/recipes" />; // ② 불러오기 실패
  return <RecipeBrowser recipes={recipes} />; // ① 목록 있음
}
