import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { PageHeader, Skeleton } from "../../components";
import { pageMain } from "@/app/ui";
import { HouseholdNameForm } from "./household-name-form";

// 가구 이름 고치기 (slices.md S21). Figma에 없어 새 화면으로 만든다 (2026-12-19 사용자)
// 모양은 내 정보·계정(S21-2)의 이름 칸 + 아래 저장 버튼을 따른다 [가정]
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
