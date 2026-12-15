import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { WelcomeForm } from "./welcome-form";
import { helperText, pageMain } from "@/app/ui";

// 처음 로그인한 사람만: 내 이름, 가구 이름 (slices.md S5)
export default function WelcomePage() {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className={`px-4 pt-12 ${helperText}`}>불러오는 중…</p>}>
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
