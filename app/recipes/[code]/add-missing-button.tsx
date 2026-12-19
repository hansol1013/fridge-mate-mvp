"use client";

import { useCallback, useState } from "react";
import { Toast } from "../../toast";
import { button } from "../../ui";

// "없는 재료 N개 살 것에 담기" (Figma Bottom CTA). 실제로 담기는 S16이다.
// 지금은 모양만 두고, 누르면 "곧 만들어요" (2026-12-19 사용자)
export function AddMissingButton({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={button("primary", "md", "w-full")}>
        없는 재료 {count}개 살 것에 담기
      </button>
      {open && <Toast text="살 것에 담기는 곧 만들어요" onClose={close} />}
    </>
  );
}
