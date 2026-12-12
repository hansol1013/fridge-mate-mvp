import Link from "next/link";
import { Suspense } from "react";
import { HomeSummary } from "./home-summary";
import { LocalNotice } from "./local-notice";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <h1 className="text-2xl font-semibold">냉장고 메이트</h1>
      <Suspense fallback={<p className="text-lg">불러오는 중…</p>}>
        <HomeSummary />
      </Suspense>
      <Link
        href="/items/new"
        className="rounded bg-black px-4 py-3 text-center text-white"
      >
        재료 남기기
      </Link>
    </main>
  );
}
