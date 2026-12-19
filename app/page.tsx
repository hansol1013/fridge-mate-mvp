import { redirect } from "next/navigation";
import { Suspense } from "react";
import { todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { getHouseholdItems } from "@/lib/server-items";
import { BottomTabBar } from "./bottom-tab-bar";
import { PageBody, PageHeader } from "./components";
import { InventoryList } from "./inventory-list";
import { LocalImport } from "./local-import";
import { LocalNotice } from "./local-notice";
import { RecordListView } from "./record-list-view";
import { ServerInventory } from "./server-inventory";
import { FlashToast } from "./toast";
import { HomeScreenCard } from "./home-screen-card";
import { HomeHeader as HomeHeaderBar } from "./home-header";
import { helperText, pageMain } from "./ui";
import { WelcomeSplash } from "./welcome-splash";

// S2 냉장고 (홈)
export default function Home() {
  return (
    <main className={pageMain}>
      <Suspense fallback={<PageHeader title="냉장고 메이트" />}>
        <HomeHeader />
      </Suspense>
      <PageBody>
        <LocalNotice />
        <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
          <Inventory />
        </Suspense>
      </PageBody>
      {/* S1-2 저장 뒤 "N개 남겼어요 · 되돌리기" */}
      <Suspense fallback={null}>
        <FlashToast />
      </Suspense>
      <BottomTabBar active="fridge" />
      {/* S5-1 환영: 앱을 열 때마다 한 번 */}
      <Suspense fallback={<WelcomeSplash loggedIn={false} pending />}>
        <Splash />
      </Suspense>
    </main>
  );
}

async function Splash() {
  const account = await getAccount();
  return <WelcomeSplash loggedIn={account.status !== "guest"} />;
}

// 제목: 로그인 뒤 "우리집 냉장고", 그 전 "내 냉장고"
async function HomeHeader() {
  const account = await getAccount();
  const title = account.status === "member" ? `${account.householdName} 냉장고` : "내 냉장고";
  // 오른쪽 [고르기] (S23)
  return <HomeHeaderBar title={title} />;
}

// 로그인 전: 휴대폰 재료 / 로그인 뒤(가구 있음): 휴대폰 재료를 옮기고 서버 재료를 보여 준다
async function Inventory() {
  const account = await getAccount();

  // 가구에서 나왔거나 내보내진 사람은 새 가구 만들기로 (S21)
  if (account.status === "no-household") redirect("/welcome");
  if (account.status !== "member") {
    return (
      <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
        <InventoryList />
      </Suspense>
    );
  }

  const items = await getHouseholdItems(account.householdId);
  return (
    <div className="flex flex-col gap-6">
      {/* 목록을 연 날 기록 (S11, 로그인 뒤에만) */}
      <RecordListView />
      {/* 홈 화면 앱이 아니면 "홈 화면 추가" 안내 카드 (S10, 로그인 뒤에만). 알림은 우리 집 화면 스위치로 켠다 */}
      <HomeScreenCard />
      <Suspense fallback={null}>
        <LocalImport householdName={account.householdName} />
      </Suspense>
      <ServerInventory items={items} today={todayKst()} />
    </div>
  );
}
