import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { vapidPublicKey } from "@/lib/vapid";
import { LoginNeeded, NeedHousehold, PageBody, PageHeader, Skeleton } from "@/app/components";
import { pageMain } from "@/app/ui";
import { NotificationSetup } from "./notification-setup";

// 홈 화면 추가·알림 받기 (slices.md S10). 로그인 뒤에만 쓴다 (slices.md: S10~S21 은 로그인 뒤).
export default function NotificationsPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="알림 받기" back="/" />
      <Suspense fallback={<PageBody><Skeleton kind="rows" /></PageBody>}>
        <Setup />
      </Suspense>
    </main>
  );
}

async function Setup() {
  const account = await getAccount();

  // ⑥ 로그인 안 함
  if (account.status === "guest") {
    return (
      <PageBody>
        <LoginNeeded testId="notify-guest" description="로그인하면 금요일 밤에 곧 기한이 끝나는 재료를 알려드려요" />
      </PageBody>
    );
  }
  if (account.status === "no-household") {
    return (
      <PageBody>
        <NeedHousehold />
      </PageBody>
    );
  }
  return <NotificationSetup publicKey={vapidPublicKey()} />;
}
