import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { WelcomeForm } from "./welcome-form";
import { pageMain } from "@/app/ui";
import { Skeleton } from "../components";

// 처음 로그인한 사람만: 내 이름, 가구 이름 (slices.md S5)
export default function WelcomePage() {
  return (
    <main className={pageMain}>
      <Suspense fallback={<div className="px-4 pt-12"><Skeleton kind="form" /></div>}>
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
