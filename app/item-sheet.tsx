"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatKoreanDay, todayKst } from "@/lib/dates";
import { type ViewItem, isExpired, needsDecision } from "@/lib/inventory";
import { subject } from "@/lib/korean";
import { DDay } from "./components";
import { badge, button } from "./ui";

// 재료 시트 (Figma S-06 Bottom sheet 7:341, slices.md S13, decisions.md D11·D16)
// 냉장고 카드(S-05)나 결정할 재료(S-17)의 재료 이름을 누르면 아래에서 올라온다.
// 상태 (재료가 어떤지에 따라 버튼이 바뀐다):
//   - 결정 필요: [이번 주에 쓰기] [버리기]
//   - 이번 주에 쓰기: [다 썼어요] + 고치기 · 되돌리기
//   - 그냥 재고: [다 썼어요]
//   - 기한 지남: [다 썼어요] [버리기] — 쓰기로 정하기는 없음 (D11)
//   - 처리 완료(예전 방식으로 버리기로만 정한 재료, 2026-12-19 사용자): "버리기로 정함" + [냉장고에서 빼기]
//   - 로그인 전 (2026-12-19 사용자): 버튼 대신 "로그인하면 쓸 수 있어요" + [로그인]
// 고치기(→ S-07)는 로그인 뒤 모든 상태 아래에 있다.

export type SheetAction = "use" | "discard" | "used_up" | "undecide" | "finish";

export type SheetState = "guest" | "finished" | "use" | "expired" | "decide" | "stock";

export function sheetState(item: ViewItem, today: string, guest: boolean): SheetState {
  if (guest) return "guest";
  if (item.decision === "discard") return "finished";
  if (item.decision === "use") return "use";
  if (isExpired(item, today)) return "expired";
  if (needsDecision(item, today)) return "decide";
  return "stock";
}

function day(iso: string) {
  return formatKoreanDay(todayKst(new Date(iso)));
}

function metaLine(item: ViewItem, state: SheetState): string {
  const made = `${item.createdByName ? `${subject(item.createdByName)} ` : ""}${day(item.created_at)}에 남김`;
  if (state === "use" || state === "finished") {
    const who = item.decidedByName ? `${subject(item.decidedByName)} ` : "";
    const word = state === "use" ? "정함" : "버리기로 정함";
    return item.decided_at ? `${who}${word} · ${day(item.decided_at)}` : `${who}${word}`;
  }
  if (state === "expired") return `${made} · 기한이 지났어요`;
  return made;
}

const textAction =
  "text-label-m font-semibold text-font-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

export function ItemSheet({
  item,
  today,
  guest = false,
  onAction,
  onClose,
}: {
  item: ViewItem;
  today: string;
  /** 로그인 전: 버튼 대신 로그인 안내 */
  guest?: boolean;
  /** 버튼을 누르면 시트를 닫고 부른다 */
  onAction: (action: SheetAction) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const state = sheetState(item, today, guest);

  // 열 때 모달로 띄운다: 뒤 화면을 누를 수 없고, 포커스가 시트 안에 머물고, Esc 로 닫힌다
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function act(action: SheetAction) {
    ref.current?.close();
    onAction(action);
  }

  return (
    <dialog
      ref={ref}
      data-testid="item-sheet"
      aria-labelledby="item-sheet-title"
      onClose={onClose}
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
            {state === "use" && <span className={useTag}>이번 주에 쓰기</span>}
            {state === "finished" && <span className={badge}>버리기로 정함</span>}
          </div>
          {!guest && <p className="text-body-2 text-font-gray-700">{metaLine(item, state)}</p>}
        </div>

        {state === "guest" ? (
          <div className="flex w-full flex-col gap-3">
            <p data-testid="sheet-login-notice" className="text-body-2 text-font-gray-700">
              로그인하면 쓸 수 있어요. 다 썼어요·살 것·고치기는 가족과 함께 쓰는 기능이에요
            </p>
            <Link href="/login" className={button("primary", "md", "w-full")}>
              로그인
            </Link>
          </div>
        ) : (
          <>
            <div className="flex w-full gap-2">
              {state === "decide" && (
                <>
                  <button type="button" onClick={() => act("use")} className={button("primary", "md", "flex-1")}>
                    이번 주에 쓰기
                  </button>
                  <button type="button" onClick={() => act("discard")} className={button("secondary", "md", "flex-1")}>
                    버리기
                  </button>
                </>
              )}
              {(state === "use" || state === "stock") && (
                <button type="button" onClick={() => act("used_up")} className={button("primary", "md", "flex-1")}>
                  다 썼어요
                </button>
              )}
              {state === "expired" && (
                <>
                  <button type="button" onClick={() => act("used_up")} className={button("primary", "md", "flex-1")}>
                    다 썼어요
                  </button>
                  <button type="button" onClick={() => act("discard")} className={button("secondary", "md", "flex-1")}>
                    버리기
                  </button>
                </>
              )}
              {state === "finished" && (
                <button type="button" onClick={() => act("finish")} className={button("primary", "md", "flex-1")}>
                  냉장고에서 빼기
                </button>
              )}
            </div>
            <div className="flex gap-6">
              <Link href={`/items/${item.key}/edit`} className={textAction}>
                고치기
              </Link>
              {state === "use" && (
                <button type="button" onClick={() => act("undecide")} className={textAction}>
                  되돌리기
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

/** "이번 주에 쓰기" 꼬리표 (Figma S-06 use tag) */
const useTag =
  "inline-flex items-center rounded-8 bg-primary-50 px-2 py-1 text-caption-1 font-medium text-primary-800";
