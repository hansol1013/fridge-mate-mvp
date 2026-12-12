import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LocalNotice } from "../local-notice";
import { getAccount } from "@/lib/account";
import { WelcomeForm } from "./welcome-form";
import { helperText, pageMain, pageTitle } from "@/app/ui";

// 처음 로그인한 사람만: 내 이름, 가구 이름 (slices.md S5)
export default function WelcomePage() {
  return (
    <main className={pageMain}>
      <LocalNotice />
      <h1 className={pageTitle}>반가워요</h1>
      <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
        <WelcomeGate />
      </Suspense>
    </main>
  );
}

async function WelcomeGate() {
  const account = await getAccount();
  if (account.status === "guest") redirect("/login");
  if (account.status === "member") redirect("/");
  return <WelcomeForm />;
}
