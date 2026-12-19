"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { isStandalone } from "@/lib/push";
import { Icon } from "./components";
import { NOTICE_SYMBOL, notice, noticeMark, textLink } from "./ui";

// 냉장고(/) 위쪽 "홈 화면 추가" 안내 카드 (slices.md S10, 디자인 07 Notice "닫기 있음").
// - 로그인한 사람 중 홈 화면 앱이 아니라 브라우저로 연 사람에게만 보인다 (아이폰·안드로이드 모두, 2026-12-19 사용자)
// - 닫으면 이 휴대폰에서는 다시 보이지 않는다
// - Figma 에 그린 화면이 없어 문구는 사용자가 고른 것 (2026-12-19)

const DISMISSED_KEY = "fridge-mate:home-screen-card-dismissed";
const CHANGE_EVENT = "fridge-mate:home-screen-card-changed";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

function shouldShow(): boolean {
  if (isStandalone()) return false;
  try {
    return localStorage.getItem(DISMISSED_KEY) !== "1";
  } catch {
    return true;
  }
}

function dismiss() {
  try {
    localStorage.setItem(DISMISSED_KEY, "1");
  } catch {
    // 저장소를 못 써도 지금 화면에서는 닫는다
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function HomeScreenCard() {
  // 서버에서는 보이지 않게 그리고, 브라우저에서 확인한 뒤 보인다
  const show = useSyncExternalStore(subscribe, shouldShow, () => false);
  if (!show) return null;

  return (
    <div data-testid="home-screen-card" role="status" className={notice("info")}>
      <span aria-hidden className={noticeMark("info")}>
        {NOTICE_SYMBOL.info}
      </span>
      <p className="flex-1">
        홈 화면에 추가하면 앱처럼 바로 열 수 있어요 ·{" "}
        <Link href="/setup/notifications" className={`font-semibold ${textLink}`}>
          추가하는 방법
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="안내 닫기"
        className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-8 text-icon-gray-600 active:bg-gray-100"
      >
        <Icon name="close" size={20} />
      </button>
    </div>
  );
}
