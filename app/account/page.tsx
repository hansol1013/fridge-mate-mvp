import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";
import { LoginNeeded, PageHeader, Skeleton } from "../components";
import { pageMain } from "@/app/ui";
import { AccountView } from "./account-view";

// 내 정보·계정 (slices.md S21, Figma S21-2 기본 40:1431 · 나가기 확인 50:2254 · 혼자 50:2301 · 탈퇴 확인 40:1477)
export default function AccountPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="내 정보·계정" back="/household" />
      <Suspense fallback={<div className="px-4"><Skeleton kind="rows" /></div>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const account = await getAccount();
  if (account.status === "guest") {
    return (
      <LoginNeeded testId="account-guest" description="내 이름과 계정을 관리할 수 있어요" />
    );
  }
  // 이름은 가구를 만들 때 정한다
  if (account.status === "no-household") redirect("/welcome");

  const supabase = await createClient();
  const [{ data: claims }, { count }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase
      .from("household_members")
      .select("user_id", { count: "exact", head: true })
      .eq("household_id", account.householdId),
  ]);
  const email = typeof claims?.claims?.email === "string" ? claims.claims.email : null;

  return (
    <AccountView
      displayName={account.displayName}
      email={email}
      householdName={account.householdName}
      alone={(count ?? 1) <= 1}
    />
  );
}
