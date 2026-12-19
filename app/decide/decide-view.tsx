"use client";

import Link from "next/link";
import { useState } from "react";
import { formatKoreanDay, todayKst } from "@/lib/dates";
import { type ViewItem, groupItems } from "@/lib/inventory";
import { subject } from "@/lib/korean";
import { DDay, EmptyState } from "../components";
import { ItemSheet } from "../item-sheet";
import { Toast } from "../toast";
import { badge, button } from "../ui";

// 결정할 재료 (Figma S-17, slices.md S3·S4, decisions.md D9·D11·D12 2026-12-15)
// 결정할 재료를 유통기한 빠른 순으로 한 목록에 보여 준다. 모든 행이 같은 모양이다.
// 정하면 끝: 버튼 대신 결과 꼬리표 + 정한 사람. 다음에 열면 정한 행은 없다.
// 기한 지난 재료도 [버리기][쓰기] 둘 다 고른다 (2026-12-15 사용자).

// 재료 이름을 누르면 재료 시트(S-06)가 열린다 (slices.md S13, 디자인 06 SC-2). 시트에서 고른 것도 이 행의 결과가 된다.

type Decision = "use" | "discard";
/** 행의 결과: 쓰기 · 버리기 · 다 썼어요(시트에서, 기한 지난 재료) */
type RowResult = Decision | "used_up";

const RESULT_LABEL: Record<RowResult, string> = {
  use: "쓰기로 정함",
  discard: "버리기로 정함",
  used_up: "다 썼어요",
};

export function DecideView({
  items,
  today,
  myName,
  onDecide,
  onUndo,
  onUsedUp,
}: {
  items: ViewItem[];
  today: string;
  /** 정한 사람 이름 (로그인 뒤). 로그인 전에는 없음 */
  myName?: string | null;
  /** 저장. 실패하면 false */
  onDecide: (key: string, decision: Decision) => boolean | Promise<boolean>;
  /** 되돌리기. 없으면 토스트에 되돌리기를 보여 주지 않는다 */
  onUndo?: (key: string) => void;
  /** 다 썼어요 (로그인 뒤에만). 없으면 시트가 로그인 안내를 보여 준다 */
  onUsedUp?: (key: string) => Promise<boolean>;
}) {
  // 화면을 연 순간의 결정할 재료. 정한 행도 이 화면에서는 남겨 결과를 보여 준다.
  const [rows] = useState(() => groupItems(items, today).decide);
  const [results, setResults] = useState<Record<string, RowResult>>({});
  const [toast, setToast] = useState<{ key: string; text: string; failed?: boolean; usedUp?: boolean } | null>(
    null,
  );
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openItem = openKey ? rows.find((item) => item.key === openKey) : undefined;

  async function decide(item: ViewItem, decision: Decision) {
    setResults((r) => ({ ...r, [item.key]: decision }));
    const word = decision === "use" ? "쓰기로" : "버리기로";
    setToast({ key: item.key, text: `${item.name} ${word} 정했어요` });
    let ok = false;
    try {
      ok = await onDecide(item.key, decision);
    } catch {
      // 네트워크 오류도 실패로 보여 준다
    }
    if (!ok) {
      setResults((r) => {
        const next = { ...r };
        delete next[item.key];
        return next;
      });
      setToast({ key: item.key, text: "저장하지 못했어요. 다시 눌러 주세요", failed: true });
    }
  }

  async function markUsedUp(item: ViewItem) {
    if (!onUsedUp) return;
    setResults((r) => ({ ...r, [item.key]: "used_up" }));
    let ok = false;
    try {
      ok = await onUsedUp(item.key);
    } catch {
      // 네트워크 오류도 실패로 보여 준다
    }
    if (ok) {
      // 다 썼어요 되돌리기는 냉장고 화면에서 한다 (이 화면은 결정할 재료만 다룬다)
      setToast({ key: item.key, text: "살 것에 담았어요", usedUp: true });
    } else {
      setResults((r) => {
        const next = { ...r };
        delete next[item.key];
        return next;
      });
      setToast({ key: item.key, text: "저장하지 못했어요. 다시 눌러 주세요", failed: true });
    }
  }

  function undo(key: string) {
    onUndo?.(key);
    setResults((r) => {
      const next = { ...r };
      delete next[key];
      return next;
    });
  }

  const allDone = rows.every((item) => results[item.key]);

  return (
    <div className="flex flex-1 flex-col">
      {allDone ? (
        // 다 정함 (Figma S-17 다 정함)
        <EmptyState
          testId="decide-done"
          face="fresh"
          title="모두 정했어요"
          description="정한 재료는 냉장고에서 볼 수 있어요"
          action={
            <Link href="/" className={button("tonal", "md")}>
              냉장고로
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-2 px-4 pt-2 pb-8">
          <p className="text-body-2 text-font-gray-700">
            유통기한이 7일 안으로 다가왔어요. 이번 주에 쓸지 정해 주세요
          </p>
          <ul data-testid="decide-list" className="flex flex-col">
            {rows.map((item) => {
              const result = results[item.key];
              const madeOn = formatKoreanDay(todayKst(new Date(item.created_at)));
              return (
                <li key={item.key} className="flex min-h-14 items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenKey(item.key)}
                        aria-haspopup="dialog"
                        className="text-left text-body-1 font-semibold text-font-gray-900 underline-offset-2 active:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                      >
                        {item.name}
                      </button>
                      <span className={badge}>{item.storage}</span>
                      <DDay expiresOn={item.expires_on} today={today} />
                    </span>
                    <span className="text-body-2 text-font-gray-700">
                      {result
                        ? myName
                          ? `${subject(myName)} 정함`
                          : "방금 정함"
                        : `${item.createdByName ? `${subject(item.createdByName)} ` : ""}${madeOn}에 남김`}
                    </span>
                  </div>
                  {result ? (
                    <span
                      data-testid="decided-tag"
                      className={`inline-flex h-9 shrink-0 items-center rounded-8 px-3 text-label-m font-semibold ${
                        result === "discard" ? "bg-background-gray-100 text-font-gray-700" : "bg-primary-50 text-primary-800"
                      }`}
                    >
                      {RESULT_LABEL[result]}
                    </span>
                  ) : (
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => void decide(item, "discard")} className={button("secondary", "sm")}>
                        버리기
                      </button>
                      <button type="button" onClick={() => void decide(item, "use")} className={button("tonal", "sm")}>
                        쓰기
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {openItem && (
        <ItemSheet
          item={openItem}
          today={today}
          guest={!onUsedUp}
          onClose={() => setOpenKey(null)}
          onAction={(action) => {
            if (action === "use" || action === "discard") void decide(openItem, action);
            else if (action === "used_up") void markUsedUp(openItem);
          }}
        />
      )}

      {toast && (
        <Toast
          text={toast.text}
          onClose={() => setToast(null)}
          onAction={!toast.failed && !toast.usedUp && onUndo ? () => undo(toast.key) : undefined}
        />
      )}
    </div>
  );
}
