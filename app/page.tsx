import { Suspense } from "react";
import { InventoryList } from "./inventory-list";
import { LocalNotice } from "./local-notice";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <h1 className="text-2xl font-semibold">냉장고 메이트</h1>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <InventoryList />
      </Suspense>
    </main>
  );
}
