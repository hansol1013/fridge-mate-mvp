import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { formatShort, todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { countListViewDays, getLatestInvite, getMembers } from "@/lib/household";
import { BottomTabBar } from "../bottom-tab-bar";
import { EmptyState, PageBody, PageHeader, SectionHeader } from "../components";
import { InviteBox } from "./invite-box";
import { NotifySetting } from "./notify-setting";
import { vapidPublicKey } from "@/lib/vapid";
import { badge, button, helperText, pageMain } from "@/app/ui";

// 가구 화면: 구성원 이름 목록 + 초대 링크 (slices.md S8) + 설정 > 금요일 밤에 알려 주기 (S10·S15)
export default function HouseholdPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="우리 집" />
      <PageBody>
        <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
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
      <EmptyState
        testId="household-guest"
        face="default"
        title="로그인하면 함께 쓸 수 있어요"
        description="가족을 초대하면 같은 냉장고를 같이 보고 함께 정해요"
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
        title="이름과 가구를 정해 주세요"
        action={
          <Link href="/welcome" className={button("tonal", "md")}>
            이름과 가구 정하기
          </Link>
        }
      />
    );
  }

  const monthStart = `${todayKst().slice(0, 7)}-01`; // 이번 달 1일 (한국 날짜)
  const [members, invite, h, viewDays] = await Promise.all([
    getMembers(account.householdId),
    getLatestInvite(account.householdId),
    headers(),
    countListViewDays(account.householdId, monthStart),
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
        <p className="flex min-h-14 items-center text-body-1 text-font-gray-900">{account.householdName} 냉장고</p>
      </section>

      <section className="flex flex-col gap-1">
        <SectionHeader title="구성원" count={members.length} />
        <ul data-testid="member-list" className="divide-y divide-border-gray-100">
          {members.map((name, i) => (
            <li key={i} className="flex min-h-14 items-center gap-2 text-body-1 text-font-gray-900">
              {name}
              {/* [가정] 이름이 같으면 나로 본다 (구성원 목록에 사람 번호가 없어서) */}
              {name === account.displayName && <span className={badge}>나</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SectionHeader title="함께 쓸 사람 초대하기" />
        <InviteBox url={url} expiresLabel={expiresLabel} expired={expired} />
      </section>

      <section className="flex flex-col gap-1">
        <SectionHeader title="설정" />
        <NotifySetting publicKey={vapidPublicKey()} />
      </section>

      {/* S11 확인용: 이번 달 재고 목록을 연 날 (가구 단위, 하루 한 번) */}
      <section className="flex flex-col gap-1">
        <SectionHeader title="기록" />
        <p data-testid="list-view-days" className="flex min-h-14 items-center text-body-1 text-font-gray-900">
          이번 달 목록을 연 날: {viewDays}일
        </p>
      </section>
    </div>
  );
}
