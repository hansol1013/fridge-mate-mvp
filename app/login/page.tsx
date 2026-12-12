import Link from "next/link";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/next-path";
import { LocalNotice } from "../local-notice";
import { LoginForm } from "./login-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">로그인</h1>
        <Link href="/" className="text-sm underline">
          처음으로
        </Link>
      </div>
      <p className="text-sm text-gray-600">
        이메일로 로그인 링크를 보내 드려요. 비밀번호는 없어요.
      </p>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <LinkErrorAware searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

// 주소의 ?error=link (링크가 만료되었거나 잘못됨), ?next=/invite/… (초대에서 옴, S9)
async function LinkErrorAware({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error, next } = await searchParams;
  return <LoginForm linkError={error === "link"} next={safeNextPath(next)} />;
}
