import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { safeNextPath } from "@/lib/next-path";
import { WelcomeForm } from "./welcome-form";
import { pageMain } from "@/app/ui";
import { Skeleton } from "../components";

// 처음 로그인한 사람만: 내 이름, 가구 이름 (slices.md S5)
// ?next=: 영수증 창에서 왔으면 가구를 정한 뒤 그 창으로 돌아간다 (S24)
export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<div className="px-4 pt-12"><Skeleton kind="form" /></div>}>
        <WelcomeGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function WelcomeGate({ searchParams }: Pick<PageProps<"/welcome">, "searchParams">) {
  const [account, { next: nextValue }] = await Promise.all([getAccount(), searchParams]);
  const next = safeNextPath(nextValue);
  if (account.status === "guest") redirect("/login");
  if (account.status === "member") redirect(next ?? "/");
  return <WelcomeForm next={next} />;
}
