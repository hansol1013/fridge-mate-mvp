"use client";

import { useEffect, useRef } from "react";
import { button } from "@/app/ui";
import { InviteBox } from "./invite-box";

export type InviteInfo = { url: string | null; expiresLabel: string | null; expired: boolean };

// "가족 초대하기"를 누르면 아래에서 올라오는 창 (Figma S21-1 초대 창, 2026-12-23 사용자 2안).
// 재료 시트(app/item-sheet.tsx)와 같은 방식: 뒤 화면을 막고, 바깥이나 Esc 로 닫힌다
export function InviteSheet({ invite, onClose }: { invite: InviteInfo; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // 첫 포커스가 링크 칸으로 가면 주소가 통째로 선택돼 보여서 제목에 둔다
    title.current?.focus();
  }, []);

  return (
    <dialog
      ref={ref}
      data-testid="invite-sheet"
      aria-labelledby="invite-sheet-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 mx-auto w-full max-w-md overflow-visible bg-transparent p-0 backdrop:bg-overlay"
    >
      <div className="flex max-h-[85dvh] flex-col gap-4 overflow-y-auto rounded-t-20 bg-background-gray-0 px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-level-4">
        <span aria-hidden className="h-1 w-10 shrink-0 self-center rounded-full bg-border-gray-300" />
        <h2
          ref={title}
          id="invite-sheet-title"
          tabIndex={-1}
          className="text-tutie-2 font-semibold text-font-gray-900 focus:outline-none"
        >
          가족 초대하기
        </h2>
        <InviteBox {...invite} />
        <button type="button" onClick={() => ref.current?.close()} className={button("secondary", "md", "w-full")}>
          닫기
        </button>
      </div>
    </dialog>
  );
}
