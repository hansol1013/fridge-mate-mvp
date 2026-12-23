"use client";

import { useRouter } from "next/navigation";
import { useCallback, useId, useState } from "react";
import type { ShoppingItem, ShoppingSource } from "@/lib/shopping";
import { EmptyState, Icon } from "../components";
import { IngredientThumb } from "../ingredient-thumb";
import { Toast, useToast } from "../toast";
import { button, card } from "../ui";
import { skipShoppingItem, undoSkipShoppingItem } from "./shopping-actions";

// 살 것 목록 (Figma S19 · Shopping row 7:182 · 산 재료 고름 27:860, slices.md S19). 1안 "재료 목록" (2026-12-23).
// 행을 눌러 산 재료를 고르고 "산 재료 N개 남기기" → 구분·기한 정하기(S1-2). "빼기"는 목록에서만 뺀다.

const SOURCE_LABEL: Record<ShoppingSource, string> = {
  used_up: "다 썼어요",
  search: "검색",
  recipe: "레시피",
};

type ToastState = { text: string; actionLabel?: string; onAction?: () => void };

/** 목록 위 문장: 몇 개 중 몇 개를 샀는지. 누르는 말이 아니라서 알약 모양을 쓰지 않는다 */
function statusText(total: number, bought: number) {
  if (bought === 0) return `살 것이 ${total}개 있어요`;
  if (total === 1) return "샀어요";
  return bought === total ? `${total}개 모두 샀어요` : `${total}개 중 ${bought}개를 샀어요`;
}

const focusInside = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700";

export function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const router = useRouter();
  const metaId = useId();
  const [picked, setPicked] = useState<string[]>([]);
  // 방금 뺀 것. 서버 목록이 새로 올 때까지 바로 숨긴다
  const [hidden, setHidden] = useState<string[]>([]);
  const [toast, setToast] = useToast<ToastState>();
  const close = useCallback(() => setToast(null), [setToast]);

  const visible = items.filter((item) => !hidden.includes(item.id));
  // 가족이 먼저 사거나 뺀 것은 고른 것에서도 빠진다
  const chosen = visible.filter((item) => picked.includes(item.id)).map((item) => item.id);

  const toggle = (id: string) =>
    setPicked((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  const show = (id: string) => setHidden((prev) => prev.filter((h) => h !== id));

  async function skip(item: ShoppingItem) {
    setHidden((prev) => [...prev, item.id]);
    if (await skipShoppingItem(item.id).catch(() => false)) {
      setToast({
        text: "살 것에서 뺐어요",
        onAction: async () => {
          if (await undoSkipShoppingItem(item.id).catch(() => false)) show(item.id);
          else setToast({ text: "되돌리지 못했어요" });
        },
      });
    } else {
      show(item.id);
      setToast({ text: "저장하지 못했어요", actionLabel: "다시 시도", onAction: () => void skip(item) });
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      {visible.length === 0 ? (
        // 비어 있음 (Figma S19 빈)
        <EmptyState
          testId="shopping-empty"
          face="default"
          title="살 것이 없어요"
          description="다 쓴 재료나 검색한 재료가 여기에 담겨요"
        />
      ) : (
        <>
          <section className="flex flex-col gap-4 pb-8">
            <div>
              <h2 data-testid="shopping-status" aria-live="polite" className="text-tutie-2 font-semibold text-font-gray-900">
                {statusText(visible.length, chosen.length)}
              </h2>
              <p className="mt-1 text-body-2 text-font-gray-700">
                {chosen.length === 0 ? "산 재료를 눌러 골라 주세요" : "유통기한은 다음 화면에서 정해요"}
              </p>
            </div>
            <ul data-testid="shopping-list" className={`${card} divide-y divide-border-gray-100 overflow-hidden`}>
              {visible.map((item) => {
                const on = chosen.includes(item.id);
                const describedBy = `${metaId}-${item.id}`;
                return (
                  <li key={item.id} className="flex min-h-16 items-stretch pr-3">
                    {/* 빼기를 뺀 행 전체가 누르는 곳 (07 Checkbox). 이름이 같은 재료는 구분·이유·사람으로 구별한다 */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`${item.name} 샀어요`}
                      aria-describedby={describedBy}
                      onClick={() => toggle(item.id)}
                      className={`flex min-w-0 flex-1 items-center gap-2 rounded-8 py-2 pl-3 text-left ${focusInside}`}
                    >
                      <span
                        aria-hidden
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-4 border-2 ${
                          on
                            ? "border-primary-800 bg-primary-800 text-font-w-gray-0"
                            : "border-border-gray-300 bg-background-gray-0"
                        }`}
                      >
                        {on && <Icon name="check" size={20} />}
                      </span>
                      <IngredientThumb name={item.name} storage={item.storage} />
                      <span className="ml-1 flex min-w-0 flex-1 flex-col">
                        <span className="line-clamp-2 text-body-1 font-semibold break-keep text-font-gray-900 [overflow-wrap:anywhere]">
                          {item.name}
                        </span>
                        <span id={describedBy} data-testid="shopping-meta" className="truncate text-body-2 text-font-gray-700">
                          {item.storage} · {SOURCE_LABEL[item.source]}
                          {item.createdByName ? ` · ${item.createdByName}` : ""}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`${item.name} 빼기`}
                      aria-describedby={describedBy}
                      onClick={() => void skip(item)}
                      // 보이는 높이는 36, 누르는 곳은 위아래로 넓혀 44
                      className={button("secondary", "sm", "relative ml-2 shrink-0 self-center after:absolute after:-inset-[5px] after:content-['']")}
                    >
                      빼기
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 하단 CTA: 고른 것이 없으면 회색이고 누를 수 없다. 이유는 목록 위 문장이 알려 준다 */}
          <div className="sticky bottom-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom))] -mx-4 mt-auto bg-background-gray-0 px-4 py-3 shadow-level-1">
            <button
              type="button"
              disabled={chosen.length === 0}
              onClick={() => router.push(`/items/new?bought=${chosen.join(",")}`)}
              className={button("primary", "md", "w-full disabled:bg-background-gray-100 disabled:text-font-gray-700 disabled:opacity-100")}
            >
              {chosen.length > 0 ? `산 재료 ${chosen.length}개 남기기` : "산 재료 남기기"}
            </button>
          </div>
        </>
      )}

      {toast && (
        <Toast
          key={toast.id}
          text={toast.text}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          onClose={close}
          aboveCta={visible.length > 0}
        />
      )}
    </div>
  );
}
