import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { getHouseholdItemNames } from "@/lib/server-items";
import { LocalNewItemForm, NewItemForm } from "./new-item-form";
import { pageMain } from "@/app/ui";
import { Skeleton } from "../../components";

// S1-1 재료 고르기 → S1-2 구분·기한 정하기 (헤더는 단계마다 폼이 그린다)
export default function NewItemPage() {
  return (
    <main className={pageMain}>
      <Suspense fallback={<div className="px-4 pt-6"><Skeleton kind="cards" /></div>}>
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
    <Suspense fallback={<div className="px-4 pt-6"><Skeleton kind="cards" /></div>}>
      <LocalNewItemForm />
    </Suspense>
  );
}
