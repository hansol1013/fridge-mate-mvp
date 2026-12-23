import { Suspense } from "react";
import { todayKst } from "@/lib/dates";
import { getAccount, preload } from "@/lib/account";
import { getHouseholdItems } from "@/lib/server-items";
import { NeedHousehold, PageHeader, Skeleton } from "../components";
import { pageMain } from "../ui";
import { LocalDecide } from "./local-decide";
import { DecideView } from "./decide-view";

// S3 곧 기한이 끝나요 (홈의 "곧 기한이 끝나요 N개" 띠에서 들어온다)
export default function DecidePage() {
  return (
    <main className={pageMain}>
      <PageHeader title="곧 기한이 끝나요" back="/" />
      <Suspense fallback={<div className="px-4"><Skeleton kind="rows" /></div>}>
        <DecideForAccount />
      </Suspense>
    </main>
  );
}

async function DecideForAccount() {
  const loading = preload(getHouseholdItems);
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
  const items = await loading;
  return <DecideView items={items} today={todayKst()} myName={account.displayName} server />;
}
