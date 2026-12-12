import Link from "next/link";
import { Suspense } from "react";
import { LocalNotice } from "../../local-notice";
import { getAccount } from "@/lib/account";
import { LocalNewItemForm, NewItemForm } from "./new-item-form";

export default function NewItemPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">재료 남기기</h1>
        <Link href="/" className="text-sm underline">
          처음으로
        </Link>
      </div>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <FormForAccount />
      </Suspense>
    </main>
  );
}

// 로그인 뒤(가구 있음): 서버에 저장 (S7) / 그 외: 이 휴대폰에 저장 (S1)
async function FormForAccount() {
  const account = await getAccount();
  if (account.status === "member") {
    return <NewItemForm mode="server" initialStorage={account.lastStorage} />;
  }
  return (
    <Suspense fallback={<p>불러오는 중…</p>}>
      <LocalNewItemForm />
    </Suspense>
  );
}
