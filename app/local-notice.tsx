import Link from "next/link";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { signOut } from "./auth-actions";
import { Icon } from "./components";
import { textLink } from "./ui";

// 냉장고 화면 위 안내 (decisions.md D1, slices.md S5)
//  - 로그인 전: Figma S2 로그인 안 함의 안내 띠 "이 휴대폰에만 저장돼요 · 로그인"
//  - 로그인 후: "지은님 · 로그아웃"
//    [가정] 디자인은 로그아웃을 S21-2 내 정보·계정에 두지만 S21-2 은 아직 없어서(4단계) 여기 작게 둔다.
// 로그인 상태는 쿠키에서 읽으므로 <Suspense> 안에서 나중에 채워진다.
export function LocalNotice() {
  return (
    <Suspense fallback={null}>
      <AccountBar />
    </Suspense>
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

function InfoBar({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-testid="account-bar"
      className="flex items-start gap-2 rounded-12 bg-primary-50 px-4 py-3 text-body-2 text-font-gray-900"
    >
      <Icon name="info" size={20} className="text-primary-800" />
      <p className="flex flex-wrap items-center gap-x-1">{children}</p>
    </div>
  );
}

async function AccountBar() {
  const account = await getAccount();

  // 로그인 전: 띠 전체가 로그인 링크다 (slices.md S5, Figma 기록 09 — 2026-12-19)
  if (account.status === "guest") {
    return (
      <Link
        href="/login"
        data-testid="account-bar"
        className="flex items-start gap-2 rounded-12 bg-primary-50 px-4 py-3 text-body-2 text-font-gray-900 active:bg-primary-100"
      >
        <Icon name="info" size={20} className="text-primary-800" />
        <p className="flex flex-wrap items-center gap-x-1">
          <span>이 휴대폰에만 저장돼요 ·</span>
          <span className={`font-semibold ${textLink}`}>로그인</span>
          <span>하면 가족과 함께 써요</span>
        </p>
      </Link>
    );
  }

  if (account.status === "no-household") {
    return (
      <InfoBar>
        <Link href="/welcome" className={`font-semibold ${textLink}`}>
          이름과 가구 정하기
        </Link>
        <span>·</span>
        <SignOutButton />
      </InfoBar>
    );
  }

  return (
    <div data-testid="account-bar" className="flex flex-wrap items-center gap-2 text-body-2 text-font-gray-700">
      {/* 가구 이름은 위 제목에 있고 우리 집 화면은 하단 탭으로 간다 */}
      <span>{account.displayName}님</span>
      <span aria-hidden>·</span>
      <SignOutButton />
    </div>
  );
}
