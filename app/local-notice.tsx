import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { signOut } from "./auth-actions";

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
  const color = tone === "amber" ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-900";
  return (
    <div data-testid="account-bar" className={`flex items-center gap-2 rounded px-3 py-2 text-sm ${color}`}>
      {children}
    </div>
  );
}

function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className="underline">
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
        <Link href="/login" className="font-semibold underline">
          로그인
        </Link>
      </Bar>
    );
  }

  if (account.status === "no-household") {
    return (
      <Bar>
        <Link href="/welcome" className="font-semibold underline">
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
      <Link href="/household" className="underline">
        {account.householdName} 냉장고
      </Link>
      <span>·</span>
      <SignOutButton />
    </Bar>
  );
}
