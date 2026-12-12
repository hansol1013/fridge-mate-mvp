import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import type { Storage } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";
import { LocalNotice } from "../../../local-notice";
import { EditItemForm } from "./edit-item-form";
import { helperText, notice, pageMain, pageTitle, textLink } from "@/app/ui";

// 재료 고치기·지우기 (slices.md S12). 로그인 뒤 가구 재료만.
export default function EditItemPage({ params }: PageProps<"/items/[id]/edit">) {
  return (
    <main className={pageMain}>
      <LocalNotice />
      <div className="flex items-center justify-between">
        <h1 className={pageTitle}>재료 고치기</h1>
        <Link href="/" className={`text-body-2 ${textLink}`}>
          처음으로
        </Link>
      </div>
      <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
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
      <div className="flex flex-col gap-3">
        <p data-testid="item-not-found" className={notice("error")}>
          없는 재료예요
        </p>
        <Link href="/" className={`text-center text-body-2 ${textLink}`}>
          처음으로
        </Link>
      </div>
    );
  }

  return <EditItemForm itemId={id} initial={item} />;
}
