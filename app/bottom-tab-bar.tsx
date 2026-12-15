import Link from "next/link";
import { Icon } from "./components";

// 하단 탭 (Figma Bottom tab bar). 높이 72 + 기기 아래 안전 영역.
// 디자인은 탭 4개(냉장고·요리·살 것·우리 집) + 가운데 남기기 버튼이다.
// [가정] 요리·살 것 화면은 아직 없어서(4단계에서 만든다) 지금은 냉장고·남기기·우리 집만 둔다.
type Tab = "fridge" | "home";

const TABS: { key: Tab; href: string; label: string; icon: string }[] = [
  { key: "fridge", href: "/", label: "냉장고", icon: "kitchen" },
  { key: "home", href: "/household", label: "우리 집", icon: "home" },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

function TabLink({ tab, active }: { tab: (typeof TABS)[number]; active: boolean }) {
  return (
    <Link
      href={tab.href}
      aria-current={active ? "page" : undefined}
      className={`flex flex-1 flex-col items-center gap-1 pt-3 text-label-s ${focusRing} ${
        active ? "font-semibold text-primary-800" : "font-medium text-font-gray-700"
      }`}
    >
      <Icon name={tab.icon} fill={active} />
      {tab.label}
    </Link>
  );
}

export function BottomTabBar({ active }: { active: Tab }) {
  return (
    <nav
      aria-label="주요 메뉴"
      className="sticky bottom-0 z-20 mt-auto flex h-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom))] items-start border-t border-border-gray-100 bg-background-gray-0 pb-[env(safe-area-inset-bottom)]"
    >
      <TabLink tab={TABS[0]} active={active === "fridge"} />
      <div className="flex flex-1 justify-center pt-3">
        <Link
          href="/items/new"
          aria-label="재료 남기기"
          className={`flex h-12 w-12 items-center justify-center rounded-full bg-primary-800 text-font-w-gray-0 shadow-level-2 active:bg-primary-900 ${focusRing}`}
        >
          <Icon name="add" />
        </Link>
      </div>
      <TabLink tab={TABS[1]} active={active === "home"} />
    </nav>
  );
}
