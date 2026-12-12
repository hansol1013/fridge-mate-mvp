import Link from "next/link";
import { Suspense } from "react";
import { LocalNotice } from "../../local-notice";
import { getAccount } from "@/lib/account";
import { LocalNewItemForm, NewItemForm } from "./new-item-form";
import { helperText, pageMain, pageTitle, textLink } from "@/app/ui";

export default function NewItemPage() {
  return (
    <main className={pageMain}>
      <LocalNotice />
      <div className="flex items-center justify-between">
        <h1 className={pageTitle}>재료 남기기</h1>
        <Link href="/" className={`text-body-2 ${textLink}`}>
          처음으로
        </Link>
      </div>
      <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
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
    <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
      <LocalNewItemForm />
    </Suspense>
  );
}
