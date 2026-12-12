import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { signOut } from "./auth-actions";
import { textLink } from "./ui";

// 모든 화면 위 안내 (decisions.md D1, slices.md S5)
//  - 로그인 전: "이 휴대폰에만 저장돼요 · 로그인"
//  - 로그인 후: "지은 · 우리집 냉장고 · 로그아웃"
// 로그인 상태는 쿠키에서 읽으므로 <Suspense> 안에서 나중에 채워진다.
export function LocalNotice() {
  return (
    <Suspense fallback={<Bar>&nbsp;</Bar>}>
      <AccountBar />
    </Suspense>
  );
}

function Bar({ children, tone = "amber" }: { children: React.ReactNode; tone?: "amber" | "gray" }) {
  // 로그인 전(휴대폰에만 저장): 보조 노랑 / 로그인 후: 회색
  const color = tone === "amber" ? "bg-secondary-50 border border-secondary-200" : "bg-background-gray-100";
  return (
    <div
      data-testid="account-bar"
      className={`flex flex-wrap items-center gap-2 rounded-8 px-3 py-2 text-body-2 text-font-gray-900 ${color}`}
    >
      {children}
    </div>
  );
}

function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className={textLink}>
        로그아웃
      </button>
    </form>
  );
}

async function AccountBar() {
  const account = await getAccount();

  if (account.status === "guest") {
    return (
      <Bar>
        <span>이 휴대폰에만 저장돼요</span>
        <span>·</span>
        <Link href="/login" className={`font-semibold ${textLink}`}>
          로그인
        </Link>
      </Bar>
    );
  }

  if (account.status === "no-household") {
    return (
      <Bar>
        <Link href="/welcome" className={`font-semibold ${textLink}`}>
          이름과 가구 정하기
        </Link>
        <span>·</span>
        <SignOutButton />
      </Bar>
    );
  }

  return (
    <Bar tone="gray">
      <span>{account.displayName}</span>
      <span>·</span>
      <Link href="/household" className={textLink}>
        {account.householdName} 냉장고
      </Link>
      <span>·</span>
      <SignOutButton />
    </Bar>
  );
}
