import { Suspense } from "react";
import { todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { getHouseholdItems } from "@/lib/server-items";
import { PageHeader } from "../components";
import { helperText, pageMain } from "../ui";
import { LocalDecide } from "./local-decide";
import { ServerDecide } from "./server-decide";

// S-17 결정할 재료 (홈의 "결정할 재료 N개" 띠에서 들어온다)
export default function DecidePage() {
  return (
    <main className={pageMain}>
      <PageHeader title="결정할 재료" back="/" />
      <Suspense fallback={<p className={`px-4 ${helperText}`}>불러오는 중…</p>}>
        <DecideForAccount />
      </Suspense>
    </main>
  );
}

async function DecideForAccount() {
  const account = await getAccount();
  if (account.status !== "member") {
    return (
      <Suspense fallback={<p className={`px-4 ${helperText}`}>불러오는 중…</p>}>
        <LocalDecide />
      </Suspense>
    );
  }
  const items = await getHouseholdItems(account.householdId);
  return <ServerDecide items={items} today={todayKst()} myName={account.displayName} />;
}
