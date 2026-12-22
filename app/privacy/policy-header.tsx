"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/app/components";

// 로그인·우리 집 두 곳에서 들어온다. 뒤로 가면 온 곳으로 돌아간다 (초대 링크에서 로그인하던 중이어도 주소가 그대로)
export function PolicyHeader() {
  const router = useRouter();
  return (
    <header className="flex h-header shrink-0 items-center gap-1 px-4">
      <button
        type="button"
        aria-label="뒤로"
        onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
        className="-ml-3 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
      >
        <Icon name="arrow_back_ios_new" />
      </button>
      <h1 className="min-w-0 flex-1 truncate text-tutie-3 font-semibold text-font-gray-900">개인정보 처리방침</h1>
    </header>
  );
}
