"use client";

import { useCallback, useEffect, useState } from "react";
import { type Flash, clearFlash, peekFlash } from "@/lib/flash";
import { removeItems } from "@/lib/local-items";
import { undoCreateItems } from "./item-actions";
import { undoBuyShoppingItems, undoSearchShopping } from "./shopping/shopping-actions";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

/**
 * 토스트 (Figma Toast): 결과 한 줄 + "되돌리기". 하단 탭 위에 4초 동안 뜬다 (slices.md 공통 규칙, 디자인 07 Toast).
 * 되돌릴 수 없는 일만 확인 창을 띄우고, 나머지는 토스트로 알린다 (decisions.md D18).
 */
export function Toast({
  text,
  actionLabel = "되돌리기",
  onAction,
  onClose,
  aboveCta = false,
}: {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
  /** 하단 탭 위에 고정 버튼(72)이 또 있는 화면(S19)에서는 버튼을 가리지 않게 그 위에 띄운다 */
  aboveCta?: boolean;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose, text]);

  return (
    <div
      role="status"
      data-testid="toast"
      className={`fixed inset-x-0 ${
        aboveCta
          ? "bottom-[calc(var(--spacing-tab-bar)+72px+env(safe-area-inset-bottom)+12px)]"
          : "bottom-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom)+12px)]"
      } z-30 mx-auto flex w-[calc(100%-32px)] max-w-[398px] items-center justify-between gap-3 rounded-8 bg-gray-900 px-4 py-3 text-body-2 text-font-w-gray-0 shadow-level-2`}
    >
      <span>{text}</span>
      {onAction && (
        <button
          type="button"
          onClick={() => {
            onAction();
            onClose();
          }}
          className={`shrink-0 text-label-m font-semibold text-primary-200 underline underline-offset-2 ${focusRing}`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

let toastSeq = 0;

/**
 * 화면에서 띄우는 토스트 하나. 띄울 때마다 새 id 를 붙인다.
 * <Toast key={toast.id}> 로 쓰면 같은 문구가 연달아 나와도 4초를 처음부터 다시 센다.
 */
export function useToast<T extends object>() {
  const [toast, setState] = useState<(T & { id: number }) | null>(null);
  const setToast = useCallback((next: T | null) => setState(next && { ...next, id: ++toastSeq }), []);
  return [toast, setToast] as const;
}

/**
 * 앞 화면이 남긴 토스트를 한 번 보여 준다 (S1-2 저장 → S2·S19, S18 담기 → S19).
 * 전에 연 화면은 숨겨 두었다가 다시 보여 주므로(cacheComponents), 처음 그릴 때가 아니라 보일 때마다 실행되는 effect 에서 읽는다.
 */
export function FlashToast({ aboveCta }: { aboveCta?: boolean }) {
  const [flash, setFlash] = useToast<Flash>();

  useEffect(() => {
    const next = peekFlash();
    if (!next) return;
    clearFlash();
    setFlash(next);
  }, [setFlash]);
  const close = useCallback(() => setFlash(null), [setFlash]);

  if (!flash) return null;
  const undo = flash.undo;
  return (
    <Toast
      key={flash.id}
      text={flash.text}
      aboveCta={aboveCta}
      onClose={close}
      onAction={
        undo
          ? () => {
              if (undo.kind === "bought") void undoBuyShoppingItems(undo.ids, undo.shoppingIds);
              else if (undo.kind === "search") void undoSearchShopping(undo.id);
              else if (undo.kind === "local") removeItems(undo.ids);
              else void undoCreateItems(undo.ids);
            }
          : undefined
      }
    />
  );
}
