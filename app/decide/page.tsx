import { Suspense } from "react";
import { todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { getHouseholdItems } from "@/lib/server-items";
import { NeedHousehold, PageHeader, Skeleton } from "../components";
import { pageMain } from "../ui";
import { LocalDecide } from "./local-decide";
import { ServerDecide } from "./server-decide";

// S3 결정할 재료 (홈의 "결정할 재료 N개" 띠에서 들어온다)
export default function DecidePage() {
  return (
    <main className={pageMain}>
      <PageHeader title="결정할 재료" back="/" />
      <Suspense fallback={<div className="px-4"><Skeleton kind="rows" /></div>}>
        <DecideForAccount />
      </Suspense>
    </main>
  );
}

async function DecideForAccount() {
  const account = await getAccount();
  // 로그인했지만 가구가 없음 (나갔거나 내보내짐): 로그인 안내 대신 가구 정하기 안내 (화면만, 2026-12-20)
  if (account.status === "no-household") return <NeedHousehold />;
  if (account.status !== "member") {
    return (
      <Suspense fallback={<div className="px-4"><Skeleton kind="rows" /></div>}>
        <LocalDecide />
      </Suspense>
    );
  }
  const items = await getHouseholdItems(account.householdId);
  return <ServerDecide items={items} today={todayKst()} myName={account.displayName} />;
}
