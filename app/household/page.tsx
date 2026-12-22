import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { formatShort, todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { getLatestInvite, getMembers } from "@/lib/household";
import { BottomTabBar } from "../bottom-tab-bar";
import { EmptyState, Icon, PageBody, PageHeader, LoginNeeded, SectionHeader, Skeleton } from "../components";
import { LocalNotice } from "../local-notice";
import { MemberList } from "./member-list";
import { InviteBox } from "./invite-box";
import { NotifySetting } from "./notify-setting";
import { ReplayMayIntro } from "./replay-may-intro";
import { vapidPublicKey } from "@/lib/vapid";
import { button, helperText, listRow, pageMain, textLink } from "@/app/ui";

// 가구 화면: 구성원 이름 목록 + 초대 링크 (slices.md S8) + 설정 > 금요일 밤에 알려 주기 (S10·S15)
// S21: 가구 이름 고치기(→ /household/name), 구성원 내보내기, 혼자일 때 링크로 들어가기, 내 정보·계정(→ /account)
export default function HouseholdPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="우리 집" />
      <PageBody>
        <Suspense fallback={<Skeleton kind="rows" />}>
          <Household />
        </Suspense>
      </PageBody>
      <BottomTabBar active="home" />
    </main>
  );
}

async function Household() {
  const account = await getAccount();

  // ⑤ 로그인 안 함
  if (account.status === "guest") {
    return (
      <>
        {/* 로그인 전 띠 "이 휴대폰에만 저장돼요" — 냉장고와 같은 띠 (slices.md 로그인 전과 후, 2026-12-20) */}
        <LocalNotice />
        <LoginNeeded
          testId="household-guest"
          description="가족을 초대하면 같은 냉장고를 같이 보고 함께 정해요"
        />
        <ReplayMayIntro />
        <PrivacyLink />
      </>
    );
  }
  if (account.status === "no-household") {
    return (
      <EmptyState
        face="default"
        title="이름과 가구를 정해 주세요"
        action={
          <Link href="/welcome" className={button("tonal", "md")}>
            이름과 가구 정하기
          </Link>
        }
      />
    );
  }

  const [members, invite, h] = await Promise.all([
    getMembers(account.householdId),
    getLatestInvite(account.householdId),
    headers(),
  ]);

  // 지금 접속한 주소로 링크를 만든다 (localhost 또는 배포 주소)
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const url = invite ? `${proto}://${host}/invite/${invite.token}` : null;
  const expired = invite?.expired ?? false;
  const expiresLabel = invite ? formatShort(todayKst(new Date(invite.expiresAt))) : null;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1">
        <SectionHeader title="가구" />
        <Link href="/household/name" data-testid="household-name" className={`${listRow} text-body-1 text-font-gray-900`}>
          <span className="min-w-0 truncate">{account.householdName} 냉장고</span>
          <Icon name="chevron_right" className="text-icon-gray-600" />
        </Link>
      </section>

      <section className="flex flex-col gap-1">
        <SectionHeader title="구성원" count={members.length} />
        <MemberList members={members} meId={account.userId} householdName={account.householdName} />
      </section>

      <section className="flex flex-col gap-3">
        <SectionHeader title="함께 쓸 사람 초대하기" />
        <InviteBox url={url} expiresLabel={expiresLabel} expired={expired} />
        {/* 혼자일 때: 초대받은 사람이 새 가구를 잘못 만든 경우 (Figma S21-1 혼자 43:1327) */}
        {members.length === 1 && (
          <p data-testid="invite-entry" className={helperText}>
            초대 링크를 받았나요?{" "}
            <Link href="/invite" className={textLink}>
              링크로 들어가기
            </Link>
          </p>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <SectionHeader title="설정" />
        <NotifySetting publicKey={vapidPublicKey()} />
        <Link href="/account" data-testid="account-link" className={`${listRow} text-body-1 text-font-gray-900`}>
          내 정보·계정
          <Icon name="chevron_right" className="text-icon-gray-600" />
        </Link>
        <ReplayMayIntro />
        <PrivacyLink />
      </section>
    </div>
  );
}

// 개인정보 처리방침 (S21-3). 로그인 전과 후 모두 보인다 (2026-12-22 사용자)
function PrivacyLink() {
  return (
    <Link href="/privacy" data-testid="privacy-link" className={`${listRow} text-body-1 text-font-gray-900`}>
      개인정보 처리방침
      <Icon name="chevron_right" className="text-icon-gray-600" />
    </Link>
  );
}
