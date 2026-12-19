import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader } from "../components";
import { button, helperText, pageMain } from "@/app/ui";
import { AccountView } from "./account-view";

// 내 정보·계정 (slices.md S21, Figma S21-2 기본 40:1431 · 나가기 확인 50:2254 · 혼자 50:2301 · 탈퇴 확인 40:1477)
export default function AccountPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="내 정보·계정" back="/household" />
      <Suspense fallback={<p className={`px-4 ${helperText}`}>불러오는 중…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const account = await getAccount();
  if (account.status === "guest") {
    return (
      <EmptyState
        face="default"
        title="로그인하면 내 정보를 볼 수 있어요"
        action={
          <Link href="/login" className={button("tonal", "md")}>
            로그인
          </Link>
        }
      />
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
