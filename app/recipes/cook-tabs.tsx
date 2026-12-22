import Link from "next/link";
import { Icon } from "../components";
import type { RecipeListRow } from "@/lib/recipes";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

// 요리 화면 위 두 탭 (Figma Segmented tab 4:136): 만들 수 있어요(/cook, S16) · 전체 레시피(/recipes, S14)
export function CookTabs({ active }: { active: "cook" | "recipes" }) {
  const tab = (href: string, label: string, selected: boolean) => (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className={`relative flex h-10 flex-1 items-center justify-center text-label-l font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 ${
        selected ? "text-font-gray-900 after:bg-primary-800" : "text-font-gray-700 after:bg-border-gray-200"
      } ${focusRing}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="요리 보기" className="flex">
      {tab("/cook", "만들 수 있어요", active === "cook")}
      {tab("/recipes", "전체 레시피", active === "recipes")}
    </nav>
  );
}

// 레시피 행 (Figma Recipe row 7:183): 요리 이름 · 재료 n/m · "곧 기한 재료" 꼬리표
/** query: 상세 주소 뒤에 붙는 값. 상세의 뒤로 가기가 온 곳(from=cook · from=search)으로 돌아간다 */
export function RecipeRows({ rows, query }: { rows: RecipeListRow[]; query?: string }) {
  return (
    <ul data-testid="recipe-list" className="flex flex-col">
      {rows.map((r) => (
        <li key={r.code}>
          <Link
            href={query ? `/recipes/${r.code}?${query}` : `/recipes/${r.code}`}
            className={`flex min-h-14 items-center gap-3 rounded-8 py-3 active:bg-background-gray-50 ${focusRing}`}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-label-l font-semibold text-font-gray-900">{r.name}</span>
              <span className="flex items-center gap-2">
                <span className="text-body-2 text-font-gray-700">
                  재료 {r.have}/{r.total}
                </span>
                {r.soon && (
                  <span
                    data-testid="soon-tag"
                    className="rounded-4 bg-primary-50 px-[6px] py-[2px] text-caption-1 font-medium text-primary-800"
                  >
                    곧 기한 재료
                  </span>
                )}
              </span>
            </span>
            <Icon name="chevron_right" size={20} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
