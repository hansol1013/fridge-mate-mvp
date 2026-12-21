import { headers } from "next/headers";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/next-path";
import { enabledSocialProviders, isKakaoTalkBrowser, type LoginError } from "@/lib/social-login";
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

const LOGIN_ERRORS: LoginError[] = ["link", "cancel", "email", "social"];

// 주소의 ?error=link (링크가 만료되었거나 잘못됨) · cancel·email·social (카카오·구글에서 돌아옴), ?next=/invite/… (초대에서 옴, S9)
async function LinkErrorAware({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const [{ error, next: nextValue }, providers, headerList] = await Promise.all([
    searchParams,
    enabledSocialProviders(),
    headers(),
  ]);
  const next = safeNextPath(nextValue);

  // 카카오톡 안에서는 구글 로그인이 막혀서, 이 화면을 휴대폰의 기본 브라우저로 다시 연다
  let googleExternalUrl: string | null = null;
  const host = headerList.get("host");
  if (host && isKakaoTalkBrowser(headerList.get("user-agent"))) {
    const page = `https://${host}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`;
    googleExternalUrl = `kakaotalk://web/openExternal?url=${encodeURIComponent(page)}`;
  }

  return (
    <LoginForm
      error={LOGIN_ERRORS.find((value) => value === error) ?? null}
      next={next}
      providers={providers}
      googleExternalUrl={googleExternalUrl}
    />
  );
}
