import { Suspense } from "react";
import { getAccount, preload } from "@/lib/account";
import { getShoppingItems } from "@/lib/shopping";
import { BottomTabBar } from "../bottom-tab-bar";
import { LoginNeeded, NeedHousehold, PageHeader, SearchLink, Skeleton } from "../components";
import { FlashToast } from "../toast";
import { pageMain } from "../ui";
import { ShoppingList } from "./shopping-list";

// S19 살 것 (slices.md S13·S19, decisions.md D16). 하단 탭 "살 것"에서 들어온다.
// 상태: ① 비어 있음 ② 있음 ③ 로그인 안 함
export default function ShoppingPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="살 것" right={<SearchLink from="shopping" />} />
      <div className="flex flex-1 flex-col px-4 pt-2">
        <Suspense fallback={<Skeleton kind="rows" />}>
          <ShoppingForAccount />
        </Suspense>
      </div>
      {/* 산 재료를 남긴 뒤(S1-2)와 검색에서 담은 뒤(S18)의 토스트 */}
      <Suspense fallback={null}>
        <FlashToast aboveCta />
      </Suspense>
      <BottomTabBar active="shopping" />
    </main>
  );
}

async function ShoppingForAccount() {
  const loading = preload(getShoppingItems);
  const account = await getAccount();

  // 로그인했지만 가구가 없음 (나갔거나 내보내짐): 로그인 안내 대신 가구 정하기 안내 (화면만, 2026-12-20)
  if (account.status === "no-household") return <NeedHousehold />;
  // ③ 로그인 안 함 (Figma 없음, 2026-12-19 사용자: 캐릭터 + 로그인 버튼)
  if (account.status !== "member") {
    return (
      <LoginNeeded testId="shopping-guest" description="다 쓴 재료를 가족과 함께 살 것으로 모아 볼 수 있어요" />
    );
  }

  const items = await loading;
  // ① 비어 있음 ② 있음: 마지막 하나를 빼도 "되돌리기" 토스트가 남게 둘 다 목록이 그린다
  return <ShoppingList items={items} />;
}
