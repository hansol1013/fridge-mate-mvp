"use client";

import Link from "next/link";
import { markSplashSeen } from "@/lib/splash-seen";

/** 랜딩에서 앱으로 가는 링크. 앱 첫 화면(로그인 없이 시작)을 이미 본 것으로 남겨 다시 덮이지 않게 한다 */
export function StartLink({
  href = "/items/new",
  className,
  testId,
  children = "시작하기",
}: {
  href?: "/items/new" | "/login";
  className: string;
  testId?: string;
  children?: React.ReactNode;
}) {
  return (
    <Link href={href} data-testid={testId} onClick={markSplashSeen} className={className}>
      {children}
    </Link>
  );
}
