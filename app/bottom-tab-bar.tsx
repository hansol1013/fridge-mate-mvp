import Link from "next/link";
import { Icon } from "./components";
import { SoonTab } from "./soon-tab";
import { tabItem } from "./ui";

// 하단 탭 (Figma Bottom tab bar 6:153). 높이 72 + 기기 아래 안전 영역.
// 냉장고 · 요리 · (+ 남기기) · 살 것 · 우리 집.
// 요리(S14·S16)·살 것(S13) 화면은 아직 없어서, 누르면 "곧 만들어요" 토스트만 띄운다 (2026-12-17 사용자).
// 살 것 개수 배지는 0이면 숨기는데, 살 것 목록이 아직 없어 지금은 늘 숨김이다.
type Tab = "fridge" | "home";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

function TabLink({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={tabItem(active)}>
      <Icon name={icon} fill={active} />
      {label}
    </Link>
  );
}

export function BottomTabBar({ active }: { active: Tab }) {
  return (
    <nav
      aria-label="주요 메뉴"
      className="sticky bottom-0 z-20 mt-auto flex h-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom))] items-start border-t border-border-gray-100 bg-background-gray-0 pb-[env(safe-area-inset-bottom)]"
    >
      <TabLink href="/" label="냉장고" icon="kitchen" active={active === "fridge"} />
      <SoonTab label="요리" icon="restaurant_menu" />
      <div className="flex h-tab-bar flex-1 items-center justify-center">
        <Link
          href="/items/new"
          aria-label="재료 남기기"
          className={`flex h-12 w-12 items-center justify-center rounded-full bg-primary-800 text-font-w-gray-0 shadow-level-2 active:bg-primary-900 ${focusRing}`}
        >
          <Icon name="add" />
        </Link>
      </div>
      <SoonTab label="살 것" icon="shopping_cart" />
      <TabLink href="/household" label="우리 집" icon="home" active={active === "home"} />
    </nav>
  );
}
