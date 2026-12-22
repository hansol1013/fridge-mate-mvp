import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { PageHeader, Skeleton } from "../../components";
import { pageMain } from "@/app/ui";
import { HouseholdNameForm } from "./household-name-form";

// 가구 이름 고치기 (slices.md S21). Figma S21-1 가구 이름 고치기 226:2692 (2026-12-22 사용자 승인)
export default function HouseholdNamePage() {
  return (
    <main className={pageMain}>
      <PageHeader title="가구 이름" back="/household" />
      <Suspense fallback={<div className="px-4"><Skeleton kind="form" /></div>}>
        <NameGate />
      </Suspense>
    </main>
  );
}

async function NameGate() {
  const account = await getAccount();
  if (account.status === "guest") redirect("/login");
  if (account.status === "no-household") redirect("/welcome");
  return <HouseholdNameForm current={account.householdName} />;
}
