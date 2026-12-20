import { Suspense } from "react";
import { safeNextPath } from "@/lib/next-path";
import { PageHeader, Skeleton } from "../components";
import { LoginForm } from "./login-form";
import { pageMain } from "@/app/ui";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className={pageMain}>
      <PageHeader title="로그인" back="/" />
      <Suspense fallback={<div className="px-4"><Skeleton kind="form" /></div>}>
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
