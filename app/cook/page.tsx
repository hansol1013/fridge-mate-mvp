import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { getCookableRecipes } from "@/lib/recipes";
import { BottomTabBar } from "../bottom-tab-bar";
import { EmptyState, PageHeader, SectionHeader } from "../components";
import { CookTabs, RecipeRows } from "../recipes/cook-tabs";
import { LoadError } from "../recipes/load-error";
import { RecipesGuest } from "../recipes/recipes-guest";
import { button, helperText, pageMain } from "../ui";

// S16 요리 · 만들 수 있어요 (slices.md S16, Figma 27:726 · 48:1998, decisions.md D17).
// 재료가 다 있거나 1개만 없는 요리를 많이 갖춘 순으로. 곧 기한 재료를 쓰면 꼬리표.
// 상태: ① 추천 없음 ② 추천 있음 (+ 로그인 안 함 · 불러오기 실패는 S14와 같다)
export default function CookPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="요리" />
      <div className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-8">
        <CookTabs active="cook" />
        <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
          <CookableForAccount />
        </Suspense>
      </div>
      <BottomTabBar active="cook" />
    </main>
  );
}

async function CookableForAccount() {
  const account = await getAccount();
  if (account.status !== "member") return <RecipesGuest />;

  const recipes = await getCookableRecipes(account.householdId).catch(() => null);
  if (!recipes) return <LoadError href="/cook" />;

  // ① 추천 없음 (Figma 48:1998)
  if (recipes.length === 0) {
    return (
      <EmptyState
        testId="cook-empty"
        face="default"
        title="지금 재료로 만들 수 있는 요리가 없어요"
        description="재료를 더 남기면 만들 수 있는 요리를 찾아 드려요"
        action={
          <Link href="/recipes" className={button("tonal", "md")}>
            전체 레시피 보기
          </Link>
        }
      />
    );
  }

  // ② 추천 있음 (Figma 27:726)
  return (
    <section className="flex flex-col gap-2">
      <SectionHeader title="만들 수 있어요" count={recipes.length} />
      <RecipeRows rows={recipes} from="cook" />
    </section>
  );
}
