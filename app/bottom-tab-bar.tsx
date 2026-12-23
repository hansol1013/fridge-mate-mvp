import Link from "next/link";
import { Suspense } from "react";
import { getAccount, preload } from "@/lib/account";
import { receiptOpen } from "@/lib/receipt-open";
import { countShoppingItems } from "@/lib/shopping";
import { AddButton } from "./add-button";
import { Icon } from "./components";
import { tabItem } from "./ui";

// 하단 탭 (Figma Bottom tab bar 6:153). 높이 72 + 기기 아래 안전 영역.
// 냉장고 · 요리 · (+ 남기기) · 살 것 · 우리 집.
// 요리는 /recipes 링크 (S14, 2026-12-19). 예전에는 "곧 만들어요" 토스트였다.
// 살 것은 /shopping 링크 (S13, 2026-12-19). 담긴 개수 배지는 0이면 숨긴다 (Figma Count badge).
// [+]는 남기는 방법 창을 연다 (S24, 2026-12-23). 영수증 기능이 닫혀 있으면 예전처럼 /items/new 로 간다.
type Tab = "fridge" | "cook" | "shopping" | "home";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

function TabLink({
  href,
  label,
  icon,
  active,
  badge,
}: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  badge?: React.ReactNode;
}) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`relative ${tabItem(active)}`}>
      <Icon name={icon} fill={active} />
      {label}
      {badge}
    </Link>
  );
}

// 살 것 개수 (로그인 뒤 가구의 살 것). 로그인 전이거나 0이면 그리지 않는다
async function ShoppingBadge() {
  const loading = preload(countShoppingItems);
  const account = await getAccount();
  if (account.status !== "member") return null;
  const count = await loading;
  if (count === 0) return null;
  return (
    <span
      data-testid="shopping-badge"
      className="absolute top-[9px] left-[calc(50%+4px)] flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-800 px-1 text-caption-1 font-medium text-font-w-gray-0"
    >
      {count}
      <span className="sr-only">개 담김</span>
    </span>
  );
}

const addButton = `flex h-12 w-12 items-center justify-center rounded-full bg-primary-800 text-font-w-gray-0 shadow-level-2 active:bg-primary-900 ${focusRing}`;

export function BottomTabBar({ active }: { active: Tab }) {
  return (
    <nav
      aria-label="주요 메뉴"
      className="sticky bottom-0 z-20 mt-auto flex h-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom))] items-start border-t border-border-gray-100 bg-background-gray-0 pb-[env(safe-area-inset-bottom)]"
    >
      <TabLink href="/" label="냉장고" icon="kitchen" active={active === "fridge"} />
      <TabLink href="/recipes" label="요리" icon="restaurant_menu" active={active === "cook"} />
      <div className="flex h-tab-bar flex-1 items-center justify-center">
        {receiptOpen() ? (
          <AddButton className={addButton} />
        ) : (
          <Link href="/items/new" aria-label="재료 남기기" className={addButton}>
            <Icon name="add" />
          </Link>
        )}
      </div>
      <TabLink
        href="/shopping"
        label="살 것"
        icon="shopping_cart"
        active={active === "shopping"}
        badge={
          <Suspense fallback={null}>
            <ShoppingBadge />
          </Suspense>
        }
      />
      <TabLink href="/household" label="우리 집" icon="home" active={active === "home"} />
    </nav>
  );
}
