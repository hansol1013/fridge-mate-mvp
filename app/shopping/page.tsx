import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { getShoppingItems } from "@/lib/shopping";
import { BottomTabBar } from "../bottom-tab-bar";
import { EmptyState, PageHeader } from "../components";
import { button, helperText, pageMain } from "../ui";
import { ShoppingList } from "./shopping-list";

// S-13 살 것 (slices.md S13, decisions.md D16). 하단 탭 "살 것"에서 들어온다.
// 상태: ① 비어 있음 ② 있음 ③ 로그인 안 함
export default function ShoppingPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="살 것" />
      <div className="flex flex-1 flex-col px-4 pt-2">
        <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
          <ShoppingForAccount />
        </Suspense>
      </div>
      <BottomTabBar active="shopping" />
    </main>
  );
}

async function ShoppingForAccount() {
  const account = await getAccount();

  // ③ 로그인 안 함 (Figma 없음, 2026-12-19 사용자: 캐릭터 + 로그인 버튼)
  if (account.status !== "member") {
    return (
      <EmptyState
        testId="shopping-guest"
        face="default"
        title="로그인하면 쓸 수 있어요"
        description="다 쓴 재료를 가족과 함께 살 것으로 모아 볼 수 있어요"
        action={
          <Link href="/login" className={button("primary", "md")}>
            로그인
          </Link>
        }
      />
    );
  }

  const items = await getShoppingItems(account.householdId);

  // ① 비어 있음 (Figma S-13 빈)
  if (items.length === 0) {
    return (
      <EmptyState
        testId="shopping-empty"
        face="default"
        title="살 것이 없어요"
        description="다 쓴 재료나 검색한 재료가 여기에 담겨요"
      />
    );
  }

  // ② 있음
  return <ShoppingList items={items} />;
}
