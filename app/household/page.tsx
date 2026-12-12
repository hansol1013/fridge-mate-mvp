import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { formatShort, todayKst } from "@/lib/dates";
import { getAccount } from "@/lib/account";
import { getLatestInvite, getMembers } from "@/lib/household";
import { LocalNotice } from "../local-notice";
import { InviteBox } from "./invite-box";

// 가구 화면: 구성원 이름 목록 + 초대 링크 (slices.md S8)
export default function HouseholdPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <LocalNotice />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">우리 가구</h1>
        <Link href="/" className="text-sm underline">
          처음으로
        </Link>
      </div>
      <Suspense fallback={<p>불러오는 중…</p>}>
        <Household />
      </Suspense>
    </main>
  );
}

async function Household() {
  const account = await getAccount();

  // ⑤ 로그인 안 함
  if (account.status === "guest") {
    return (
      <div className="flex flex-col gap-3">
        <p data-testid="household-guest">로그인하면 함께 쓸 수 있어요</p>
        <Link href="/login" className="rounded bg-black px-4 py-3 text-center text-white">
          로그인
        </Link>
      </div>
    );
  }
  if (account.status === "no-household") {
    return (
      <Link href="/welcome" className="rounded bg-black px-4 py-3 text-center text-white">
        이름과 가구 정하기
      </Link>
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
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{account.householdName} 냉장고</h2>
        <ul data-testid="member-list" className="divide-y rounded border border-gray-200">
          {members.map((name, i) => (
            <li key={i} className="px-3 py-2">
              {name}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">함께 쓸 사람 초대하기</h2>
        <InviteBox url={url} expiresLabel={expiresLabel} expired={expired} />
      </section>
    </div>
  );
}
