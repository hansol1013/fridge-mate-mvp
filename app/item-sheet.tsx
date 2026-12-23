"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatKoreanDay, todayKst } from "@/lib/dates";
import { type ViewItem, isExpired } from "@/lib/inventory";
import { subject } from "@/lib/korean";
import type { ClearAction } from "./clear-item";
import { DDay } from "./components";
import { badge, button } from "./ui";

// 재료 시트 (Figma S13 Bottom sheet 7:341, slices.md S13, decisions.md D11·D16)
// 냉장고 카드(S2)나 곧 기한이 끝나요(S3)의 재료 이름을 누르면 아래에서 올라온다.
// 재료 상태와 상관없이 늘 [다 썼어요] [버렸어요] (2026-12-19 사용자). 로그인 전에도 두 버튼이 된다.
// 고치기(→ S12)는 서버 재료만 되므로 로그인 뒤에만 보인다.

export function ItemSheet({
  item,
  today,
  guest = false,
  onAction,
  onClose,
}: {
  item: ViewItem;
  today: string;
  /** 로그인 전: 고치기를 숨긴다 */
  guest?: boolean;
  /** 버튼을 누르면 시트를 닫고 부른다 */
  onAction: (action: ClearAction) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const made = `${item.createdByName ? `${subject(item.createdByName)} ` : ""}${formatKoreanDay(todayKst(new Date(item.created_at)))}에 남김`;

  // 열 때 모달로 띄운다: 뒤 화면을 누를 수 없고, 포커스가 시트 안에 머물고, Esc 로 닫힌다
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // 창을 연 채 다른 화면으로 가면(고치기, 휴대폰 뒤로) 이 화면은 숨겨질 뿐 남아 있다(cacheComponents).
    // 닫지 않으면 보이지 않는 창이 새 화면을 막아 아무것도 눌리지 않는다
    return () => dialog?.close();
  }, []);

  function act(action: ClearAction) {
    ref.current?.close();
    onAction(action);
  }

  return (
    <dialog
      ref={ref}
      data-testid="item-sheet"
      aria-labelledby="item-sheet-title"
      // 닫혔다가 바로 다시 열렸으면 연 채로 둔다 (개발 중에는 React 가 위 효과를 두 번 돌린다)
      onClose={(e) => {
        if (!e.currentTarget.open) onClose();
      }}
      // 덮개(시트 바깥)를 누르면 닫힌다
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 mx-auto w-full max-w-md overflow-visible bg-transparent p-0 backdrop:bg-overlay"
    >
      <div className="flex max-h-[85dvh] flex-col items-center gap-4 overflow-y-auto rounded-t-20 bg-background-gray-0 px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-level-4">
        <span aria-hidden className="h-1 w-10 shrink-0 rounded-full bg-border-gray-300" />

        <div className="flex w-full flex-col gap-2">
          <h2 id="item-sheet-title" className="text-tutie-2 font-semibold text-font-gray-900">
            {item.name}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className={badge}>{item.storage}</span>
            <DDay expiresOn={item.expires_on} today={today} />
          </div>
          <p className="text-body-2 text-font-gray-700">
            {made}
            {isExpired(item, today) && " · 기한이 지났어요"}
          </p>
        </div>

        <div className="flex w-full gap-2">
          <button type="button" onClick={() => act("used_up")} className={button("primary", "md", "flex-1")}>
            다 썼어요
          </button>
          <button type="button" onClick={() => act("discard")} className={button("secondary", "md", "flex-1")}>
            버렸어요
          </button>
        </div>
        {!guest && (
          <Link
            href={`/items/${item.key}/edit`}
            onClick={() => ref.current?.close()}
            className="text-label-m font-semibold text-font-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
          >
            고치기
          </Link>
        )}
      </div>
    </dialog>
  );
}
