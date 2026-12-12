import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LocalNotice } from "../local-notice";
import { getAccount } from "@/lib/account";
import { WelcomeForm } from "./welcome-form";

// 처음 로그인한 사람만: 내 이름, 가구 이름 (slices.md S5)
export default function WelcomePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <h1 className="text-2xl font-semibold">반가워요</h1>
      <Suspense fallback={<p>불러오는 중…</p>}>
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
