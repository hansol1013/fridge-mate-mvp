import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { EmptyState, PageBody, PageHeader } from "@/app/components";
import { button, helperText, pageMain } from "@/app/ui";
import { NotificationSetup } from "./notification-setup";

// 알림용 공개 키: 요청 때 서버 환경 변수에서 읽는다 (이름을 나눠 써서 빌드 때 코드에 박히지 않게 한다)
// 값에 "이름=", 따옴표, 줄바꿈, 다른 줄이 섞여 붙어 있어도 공개 키 모양(65바이트, 04로 시작)인 부분만 골라 쓴다.
// 공개 키만 화면으로 넘긴다. 다른 글자(예: 비밀 키)는 넘기지 않는다.
function vapidPublicKey(): string | null {
  const name = ["NEXT_PUBLIC", "VAPID", "PUBLIC", "KEY"].join("_");
  const raw = process.env[name] ?? "";
  for (const token of raw.match(/[A-Za-z0-9_-]{80,}/g) ?? []) {
    const bytes = Buffer.from(token, "base64url");
    if (bytes.length === 65 && bytes[0] === 4) return token;
  }
  return null;
}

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
