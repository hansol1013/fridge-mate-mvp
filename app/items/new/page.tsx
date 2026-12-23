import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAccount, preload } from "@/lib/account";
import { getHouseholdItemNames } from "@/lib/server-items";
import { getShoppingItems } from "@/lib/shopping";
import { SAMPLE_RECEIPT } from "@/lib/receipt";
import { receiptOpen } from "@/lib/receipt-open";
import { BoughtForm, LocalNewItemForm, NewItemForm } from "./new-item-form";
import { pageMain } from "@/app/ui";
import { Skeleton } from "../../components";

// S1-1 재료 고르기 → S1-2 구분·기한 정하기 (헤더는 단계마다 폼이 그린다)
// ?photo=<번호>: [+] 창에서 고른 영수증 사진을 읽는다 (S24-2). 사진은 브라우저 메모리에만 있다
// ?bought=<살 것 id>,<살 것 id>: 살 것(S19)에서 산 재료를 고르고 온 경우 바로 S1-2
type Params = Promise<{ [key: string]: string | string[] | undefined }>;

export default function NewItemPage({ searchParams }: { searchParams: Params }) {
  return (
    <main className={pageMain}>
      <Suspense fallback={<div className="px-4 pt-6"><Skeleton kind="cards" /></div>}>
        <FormForAccount searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// 로그인 뒤(가구 있음): 서버에 저장 (S7) / 그 외: 이 휴대폰에 저장 (S1)
async function FormForAccount({ searchParams }: { searchParams: Params }) {
  const { bought, receipt: sample, photo } = await searchParams;
  const photoId = receiptOpen() && typeof photo === "string" ? photo : undefined;
  // 개발용 서버에서만 ?receipt=sample 로 읽은 재료 예시를 본다
  const receipt = process.env.NODE_ENV !== "production" && sample === "sample" ? SAMPLE_RECEIPT : undefined;
  // 주소의 ? 뒤만 바뀌면 Next가 앞 화면의 상태를 다시 쓴다. 사진마다 새로 시작하게 이름을 붙인다
  const formKey = photoId ?? "type";
  if (typeof bought === "string") {
    const loading = preload(getShoppingItems);
    const account = await getAccount();
    const ids = bought.split(",");
    const items =
      account.status === "member"
        ? (await loading).filter((item) => ids.includes(item.id))
        : [];
    // 이미 사거나 뺀 것뿐이면 살 것으로 돌려보낸다
    if (items.length === 0) redirect("/shopping");
    return <BoughtForm items={items.map(({ id, name, storage }) => ({ id, name, storage }))} />;
  }
  const loading = preload(getHouseholdItemNames);
  const account = await getAccount();
  if (account.status === "member") {
    const previous = await loading;
    return <NewItemForm key={formKey} mode="server" initialStorage={account.lastStorage} previous={previous} receipt={receipt} photoId={photoId} />;
  }
  return (
    <Suspense fallback={<div className="px-4 pt-6"><Skeleton kind="cards" /></div>}>
      <LocalNewItemForm key={formKey} receipt={receipt} photoId={photoId} />
    </Suspense>
  );
}
