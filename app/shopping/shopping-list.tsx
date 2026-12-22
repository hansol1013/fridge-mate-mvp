"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { ShoppingItem, ShoppingSource } from "@/lib/shopping";
import { EmptyState, Icon, SectionHeader } from "../components";
import { Toast, useToast } from "../toast";
import { button } from "../ui";
import { skipShoppingItem, undoSkipShoppingItem } from "./shopping-actions";

// 살 것 목록 (Figma S19 · Shopping row 7:182 · 산 재료 고름 27:860, slices.md S19).
// 행을 눌러 산 재료를 고르고 "산 재료 N개 남기기" → 구분·기한 정하기(S1-2). "빼기"는 목록에서만 뺀다.

const SOURCE_LABEL: Record<ShoppingSource, string> = {
  used_up: "다 썼어요",
  search: "검색",
  recipe: "레시피",
};

type ToastState = { text: string; actionLabel?: string; onAction?: () => void };

export function ShoppingList({ items }: { items: ShoppingItem[] }) {
  const router = useRouter();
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
          <section className="flex flex-col gap-2 pb-8">
            <SectionHeader title="살 것" count={visible.length} />
            <ul data-testid="shopping-list" className="flex flex-col">
              {visible.map((item) => {
                const on = chosen.includes(item.id);
                return (
                  <li key={item.id} className="flex min-h-14 items-center gap-3">
                    {/* 행 전체가 누르는 곳 (07 Checkbox) */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`${item.name} 샀어요`}
                      onClick={() => toggle(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-8 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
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
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-body-1 text-font-gray-900">{item.name}</span>
                        <span data-testid="shopping-meta" className="truncate text-body-2 text-font-gray-700">
                          {SOURCE_LABEL[item.source]}
                          {item.createdByName ? ` · ${item.createdByName}` : ""}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`${item.name} 빼기`}
                      onClick={() => void skip(item)}
                      className={button("secondary", "sm", "shrink-0 px-4")}
                    >
                      빼기
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 하단 CTA: 고른 것이 없으면 누를 수 없다 (Figma Bottom CTA "0개면 비활성") */}
          <div className="sticky bottom-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom))] -mx-4 mt-auto bg-background-gray-0 px-4 py-3 shadow-level-1">
            <button
              type="button"
              disabled={chosen.length === 0}
              onClick={() => router.push(`/items/new?bought=${chosen.join(",")}`)}
              className={button("primary", "md", "w-full")}
            >
              산 재료 {chosen.length}개 남기기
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
