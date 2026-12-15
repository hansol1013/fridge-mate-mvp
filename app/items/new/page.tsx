import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { getHouseholdItemNames } from "@/lib/server-items";
import { LocalNewItemForm, NewItemForm } from "./new-item-form";
import { helperText, pageMain } from "@/app/ui";

// S-09 재료 고르기 → S-10 구분·기한 정하기 (헤더는 단계마다 폼이 그린다)
export default function NewItemPage() {
  return (
    <main className={pageMain}>
      <Suspense fallback={<p className={`px-4 pt-6 ${helperText}`}>불러오는 중…</p>}>
        <FormForAccount />
      </Suspense>
    </main>
  );
}

// 로그인 뒤(가구 있음): 서버에 저장 (S7) / 그 외: 이 휴대폰에 저장 (S1)
async function FormForAccount() {
  const account = await getAccount();
  if (account.status === "member") {
    const previous = await getHouseholdItemNames(account.householdId);
    return <NewItemForm mode="server" initialStorage={account.lastStorage} previous={previous} />;
  }
  return (
    <Suspense fallback={<p className={`px-4 pt-6 ${helperText}`}>불러오는 중…</p>}>
      <LocalNewItemForm />
    </Suspense>
  );
}
