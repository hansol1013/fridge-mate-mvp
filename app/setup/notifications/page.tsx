import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { vapidPublicKey } from "@/lib/vapid";
import { EmptyState, PageBody, PageHeader } from "@/app/components";
import { button, helperText, pageMain } from "@/app/ui";
import { NotificationSetup } from "./notification-setup";

// 홈 화면 추가·알림 받기 (slices.md S10). 로그인 뒤에만 쓴다 (slices.md: S10~S21 은 로그인 뒤).
export default function NotificationsPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="알림 받기" back="/" />
      <PageBody>
        <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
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
      <EmptyState
        testId="notify-guest"
        face="default"
        title="로그인하면 쓸 수 있어요"
        description="로그인하면 금요일 밤에 결정할 재료를 알려드려요"
        action={
          <Link href="/login" className={button("tonal", "md")}>
            로그인
          </Link>
        }
      />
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
