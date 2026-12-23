import { Suspense } from "react";
import { getAccount, preload } from "@/lib/account";
import { todayKst } from "@/lib/dates";
import { getRecipeList } from "@/lib/recipes";
import { getHouseholdItemNames, getHouseholdItems } from "@/lib/server-items";
import { LoginNeeded, NeedHousehold, PageBody, PageHeader, Skeleton } from "../components";
import { pageMain } from "../ui";
import { SearchView } from "./search-view";

// S18 검색 + S20 요리 이름으로 찾기 (slices.md S18·S20, decisions.md D13). 냉장고·살 것 헤더의 검색 아이콘에서 들어온다.
//  ?q=굴소스 검색어 · ?from=shopping 살 것에서 옴 (뒤로·담은 뒤에 살 것으로 돌아간다)
type Params = Promise<{ [key: string]: string | string[] | undefined }>;

export default function SearchPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<PageHeader title="검색" back="/" />}>
        <Header searchParams={searchParams} />
      </Suspense>
      <PageBody>
        <Suspense fallback={<Skeleton kind="rows" />}>
          <Search searchParams={searchParams} />
        </Suspense>
      </PageBody>
    </main>
  );
}

async function Header({ searchParams }: { searchParams: Params }) {
  const { from } = await searchParams;
  return <PageHeader title="검색" back={from === "shopping" ? "/shopping" : "/"} />;
}

async function Search({ searchParams }: { searchParams: Params }) {
  const { q, from } = await searchParams;
  const loading = preload(() =>
    Promise.all([
      getHouseholdItems(),
      getHouseholdItemNames(),
      getRecipeList().catch(() => []), // 요리를 못 불러와도 재료 검색은 된다
    ]),
  );
  const account = await getAccount();
  if (account.status === "no-household") return <NeedHousehold />;
  if (account.status !== "member") {
    return <LoginNeeded testId="search-guest" description="집에 있는 재료와 유통기한을 찾아볼 수 있어요" />;
  }
  const [items, previous, recipes] = await loading;
  return (
    <SearchView
      items={items}
      previous={previous}
      recipes={recipes}
      today={todayKst()}
      initialQuery={typeof q === "string" ? q.slice(0, 50) : ""}
      fromShopping={from === "shopping"}
    />
  );
}
