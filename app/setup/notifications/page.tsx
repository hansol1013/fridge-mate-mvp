import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { vapidPublicKey } from "@/lib/vapid";
import { EmptyState, LoginNeeded, PageBody, PageHeader, Skeleton } from "@/app/components";
import { button, pageMain } from "@/app/ui";
import { NotificationSetup } from "./notification-setup";

// 홈 화면 추가·알림 받기 (slices.md S10). 로그인 뒤에만 쓴다 (slices.md: S10~S21 은 로그인 뒤).
export default function NotificationsPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="알림 받기" back="/" />
      <PageBody>
        <Suspense fallback={<Skeleton kind="rows" />}>
          <Setup />
        </Suspense>
      </PageBody>
    </main>
  );
}

async function Setup() {
  const account = await getAccount();

  // ⑥ 로그인 안 함
  if (account.status === "guest") {
    return (
      <LoginNeeded testId="notify-guest" description="로그인하면 금요일 밤에 곧 기한이 끝나는 재료를 알려드려요" />
    );
  }
  if (account.status === "no-household") {
    return (
      <EmptyState
        face="default"
        title="이름과 가구를 먼저 정해 주세요"
        action={
          <Link href="/welcome" className={button("tonal", "md")}>
            이름과 가구 정하기
          </Link>
        }
      />
    );
  }
  return <NotificationSetup publicKey={vapidPublicKey()} />;
}
