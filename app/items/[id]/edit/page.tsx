import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import type { Storage } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader, Skeleton } from "../../../components";
import { EditItemForm } from "./edit-item-form";
import { button, pageMain } from "@/app/ui";

// 재료 고치기·지우기 (slices.md S12). 로그인 뒤 가구 재료만.
export default function EditItemPage({ params }: PageProps<"/items/[id]/edit">) {
  return (
    <main className={pageMain}>
      <PageHeader title="재료 고치기" back="/" />
      <Suspense fallback={<div className="px-4"><Skeleton kind="form" /></div>}>
        <EditItem params={params} />
      </Suspense>
    </main>
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function EditItem({ params }: Pick<PageProps<"/items/[id]/edit">, "params">) {
  const { id } = await params;
  const account = await getAccount();

  // RLS 가 같은 가구 재료만 보여 준다. 지운 재료도 없는 재료로 본다.
  let item: { name: string; storage: Storage; expires_on: string | null } | null = null;
  if (account.status === "member" && UUID_RE.test(id)) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("items")
      .select("name, storage, expires_on")
      .eq("id", id)
      .is("deleted_at", null)
      .maybeSingle();
    item = data;
  }

  // ⑤ 없는 재료 (다른 가구 재료, 지운 재료, 로그인 안 함 포함)
  if (!item) {
    return (
      <EmptyState
        testId="item-not-found"
        face="soon"
        title="없는 재료예요"
        description="지웠거나 다른 가구의 재료예요."
        action={
          <Link href="/" className={button("tonal", "md")}>
            냉장고로
          </Link>
        }
      />
    );
  }

  return <EditItemForm itemId={id} initial={item} />;
}
