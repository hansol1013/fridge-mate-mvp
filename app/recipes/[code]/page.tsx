import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getAccount, preload } from "@/lib/account";
import { todayKst } from "@/lib/dates";
import { object } from "@/lib/korean";
import { getRecipeDetail, youtubeSearchUrl } from "@/lib/recipes";
import { BottomCta, DDay, LoginNeeded, NeedHousehold, PageBody, PageHeader, SectionHeader, Skeleton } from "../../components";
import { badge, button, pageMain } from "../../ui";
import { LoadError } from "../load-error";
import { AddMissingButton } from "./add-missing-button";

// S14 레시피 상세 (slices.md S14, Figma 35:1188 기본 · 48:2064 모든 재료 있음).
// 재료가 다 있으면 "모든 재료가 있어요" (2026-12-19 사용자: slices.md 문구. Figma는 "재료 N개가 모두 집에 있어요").
// 있는 재료는 냉장고에 남긴 이름(예: 삼겹살)으로 보여 준다 (2026-12-19 사용자).
// 레시피 상세에서는 다 썼어요·버렸어요를 하지 않는다. 곧 기한인 재고를 쓰면 요약 아래에 한 줄 (S16)
export default function RecipeDetailPage({ params, searchParams }: PageProps<"/recipes/[code]">) {
  return (
    <main className={pageMain}>
      <Suspense
        fallback={
          <>
            <PageHeader title="" back="/recipes" />
            <div className="px-4"><Skeleton kind="rows" /></div>
          </>
        }
      >
        <RecipeDetail params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** 검색으로 돌아갈 주소: 찾던 말과, 살 것에서 검색을 열었는지(via=shopping)를 그대로 */
function searchHref(q: string | string[] | undefined, via: string | string[] | undefined) {
  const params = new URLSearchParams();
  if (typeof q === "string" && q) params.set("q", q.slice(0, 50));
  if (via === "shopping") params.set("from", "shopping");
  return params.size ? `/search?${params}` : "/search";
}

async function RecipeDetail({
  params,
  searchParams,
}: Pick<PageProps<"/recipes/[code]">, "params" | "searchParams">) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  const loading = preload(() => getRecipeDetail(code));
  const account = await getAccount();
  // 만들 수 있어요(/cook)나 검색(/search, S20)에서 왔으면 그리로 돌아간다
  const back = query.from === "cook" ? "/cook" : query.from === "search" ? searchHref(query.q, query.via) : "/recipes";

  if (account.status === "no-household") {
    // 로그인했지만 가구가 없음: 가구 정하기 안내 (화면만, 2026-12-20)
    return (
      <>
        <PageHeader title="레시피" back={back} />
        <NeedHousehold />
      </>
    );
  }
  if (account.status !== "member") {
    return (
      <>
        <PageHeader title="레시피" back={back} />
        <LoginNeeded
          testId="recipes-guest"
          description="냉장고 재료로 만들 수 있는 요리를 볼 수 있어요"
        />
      </>
    );
  }

  let recipe;
  try {
    recipe = await loading;
  } catch {
    return (
      <>
        <PageHeader title="레시피" back={back} />
        <LoadError href={`/recipes/${code}`} />
      </>
    );
  }
  if (!recipe) notFound();

  const today = todayKst();
  const total = recipe.have.length + recipe.missing.length;
  const allHave = recipe.missing.length === 0;
  const howTo = (kind: "primary" | "secondary") => (
    <a
      href={youtubeSearchUrl(recipe.name)}
      target="_blank"
      rel="noopener noreferrer"
      className={button(kind, "md", "w-full")}
    >
      만드는 법 보기<span className="sr-only">(새 창)</span>
    </a>
  );

  return (
    <>
      <PageHeader title={recipe.name} back={back} />
      <PageBody className="gap-8">
        <div className="flex flex-col gap-2">
          <h2 data-testid="recipe-summary" className="text-heading-4 font-semibold text-font-gray-900">
            {allHave ? "모든 재료가 있어요" : `재료 ${total}개 중 ${recipe.have.length}개가 집에 있어요`}
          </h2>
          {recipe.soon.length > 0 && (
            <p data-testid="recipe-soon" className="text-body-2 text-font-gray-700">
              곧 기한인 {object(recipe.soon.join("·"))} 쓸 수 있어요
            </p>
          )}
        </div>

        {recipe.have.length > 0 && (
          <section className="flex flex-col gap-2">
            <SectionHeader title="있는 재료" count={recipe.have.length} />
            <ul data-testid="recipe-have" className="flex flex-col">
              {recipe.have.map(({ key, item }) => (
                <li key={key} className="flex min-h-14 items-center gap-2 py-2">
                  <span className="truncate text-body-1 font-medium text-font-gray-900">{item.name}</span>
                  <span className={badge}>{item.storage}</span>
                  <span className="flex-1" />
                  <DDay expiresOn={item.expires_on} today={today} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {!allHave && (
          <section className="flex flex-col gap-2">
            <SectionHeader title="없는 재료" count={recipe.missing.length} />
            <ul data-testid="recipe-missing" className="flex flex-col">
              {recipe.missing.map(({ key, substitutes }) => (
                <li key={key} className="flex min-h-14 flex-col justify-center gap-1">
                  <span className="text-body-1 font-medium text-font-gray-900">{key}</span>
                  {substitutes.length > 0 && (
                    <span className="text-body-2 text-font-gray-700">대신 {object(substitutes.join("·"))} 써도 돼요</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {!allHave && howTo("secondary")}
      </PageBody>

      <BottomCta>{allHave ? howTo("primary") : <AddMissingButton code={recipe.code} names={recipe.missing.map((m) => m.key)} />}</BottomCta>
    </>
  );
}
