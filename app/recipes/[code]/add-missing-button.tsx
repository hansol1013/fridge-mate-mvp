"use client";

import { useCallback, useState, useTransition } from "react";
import { Toast } from "../../toast";
import { button } from "../../ui";
import { addRecipeMissingToShopping, undoRecipeShopping } from "../recipe-actions";

type ToastState = { text: string; undo?: string[]; retry?: boolean } | null;

// "없는 재료 N개 살 것에 담기" (Figma Bottom CTA, slices.md S16).
// 담으면 "살 것에 N개 담았어요 · 되돌리기". 이미 살 것에 있는 재료는 다시 담지 않는다 (2026-12-19 사용자)
export function AddMissingButton({ code, names }: { code: string; names: string[] }) {
  const [toast, setToast] = useState<ToastState>(null);
  const [pending, startTransition] = useTransition();
  const close = useCallback(() => setToast(null), []);

  const add = () =>
    startTransition(async () => {
      const ids = await addRecipeMissingToShopping(code, names);
      if (ids === null) setToast({ text: "저장하지 못했어요", retry: true });
      else if (ids.length === 0) setToast({ text: "이미 살 것에 있어요" });
      else setToast({ text: `살 것에 ${ids.length}개 담았어요`, undo: ids });
    });

  const undo = (ids: string[]) =>
    startTransition(async () => {
      const ok = await undoRecipeShopping(ids);
      if (!ok) setToast({ text: "되돌리지 못했어요" });
    });

  return (
    <>
      <button type="button" onClick={add} disabled={pending} className={button("primary", "md", "w-full")}>
        없는 재료 {names.length}개 살 것에 담기
      </button>
      {toast && (
        <Toast
          key={toast.text + (toast.undo?.join() ?? "")}
          text={toast.text}
          actionLabel={toast.retry ? "다시 시도" : "되돌리기"}
          onAction={toast.retry ? add : toast.undo ? () => undo(toast.undo!) : undefined}
          onClose={close}
        />
      )}
    </>
  );
}
