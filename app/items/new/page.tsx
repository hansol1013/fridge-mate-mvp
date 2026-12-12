import Link from "next/link";
import { Suspense } from "react";
import { LocalNotice } from "../../local-notice";
import { NewItemForm } from "./new-item-form";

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
        <NewItemForm />
      </Suspense>
    </main>
  );
}
