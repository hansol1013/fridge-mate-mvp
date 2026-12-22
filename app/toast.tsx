"use client";

import { use, useCallback, useEffect, useState } from "react";
import { browser } from "react-dom";
import { type Flash, clearFlash, peekFlash } from "@/lib/flash";
import { removeItems } from "@/lib/local-items";
import { undoCreateItems } from "./item-actions";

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
}: {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose, text]);

  return (
    <div
      role="status"
      data-testid="toast"
      className="fixed inset-x-0 bottom-[calc(var(--spacing-tab-bar)+env(safe-area-inset-bottom)+12px)] z-30 mx-auto flex w-[calc(100%-32px)] max-w-[398px] items-center justify-between gap-3 rounded-8 bg-gray-900 px-4 py-3 text-body-2 text-font-w-gray-0 shadow-level-2"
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

/** 앞 화면이 남긴 토스트를 한 번 보여 준다 (S1-2 저장 → S2) */
export function FlashToast() {
  use(browser("토스트 내용은 이 탭의 sessionStorage 에 있다."));
  const [flash, setFlash] = useState<Flash | null>(() => peekFlash());

  useEffect(() => {
    clearFlash();
  }, []);

  if (!flash) return null;
  const undo = flash.undo;
  return (
    <Toast
      text={flash.text}
      onClose={() => setFlash(null)}
      onAction={
        undo
          ? () => {
              if (undo.kind === "local") removeItems(undo.ids);
              else void undoCreateItems(undo.ids);
            }
          : undefined
      }
    />
  );
}
