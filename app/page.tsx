import { Suspense } from "react";
import { todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { getHouseholdItems } from "@/lib/server-items";
import { InventoryList } from "./inventory-list";
import { LocalImport } from "./local-import";
import { LocalNotice } from "./local-notice";
import { ServerInventory } from "./server-inventory";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <h1 className="text-2xl font-semibold">냉장고 메이트</h1>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <Inventory />
      </Suspense>
    </main>
  );
}

// 로그인 전: 휴대폰 재료 / 로그인 뒤(가구 있음): 휴대폰 재료를 옮기고 서버 재료를 보여 준다
async function Inventory() {
  const account = await getAccount();

  if (account.status !== "member") {
    return (
      <Suspense fallback={<p>불러오는 중…</p>}>
        <InventoryList />
      </Suspense>
    );
  }

  const items = await getHouseholdItems(account.householdId);
  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={null}>
        <LocalImport />
      </Suspense>
      <ServerInventory items={items} today={todayKst()} />
    </div>
  );
}
