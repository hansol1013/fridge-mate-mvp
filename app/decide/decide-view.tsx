"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatKoreanDay, todayKst } from "@/lib/dates";
import { type ViewItem, groupItems, sortByExpiry } from "@/lib/inventory";
import { subject } from "@/lib/korean";
import { type ClearAction, clearItem, clearedText, undoClearItem } from "../clear-item";
import { DDay, EmptyState } from "../components";
import { ItemSheet } from "../item-sheet";
import { Toast, useToast } from "../toast";
import { badge, button } from "../ui";

// 곧 기한이 끝나요 (Figma S3, slices.md S3, decisions.md D9·D11·D12 2026-12-19)
// 유통기한 7일 안 재료를 빠른 순으로 한 목록에 보여 준다. 모든 행이 같은 모양이다.
// [버렸어요] [다 썼어요]를 누르면 바로 냉장고에서 빠지고, 이 화면에는 결과가 남는다. 다음에 열면 그 행은 없다.
// 재료 이름을 누르면 재료 시트(S13)가 열린다. 시트에서 고른 것도 이 행의 결과가 된다.

const RESULT_LABEL: Record<ClearAction, string> = { used_up: "다 썼어요", discard: "버렸어요" };

export function DecideView({
  items,
  today,
  myName,
  server = false,
}: {
  items: ViewItem[];
  today: string;
  /** 치운 사람 이름 (로그인 뒤). 로그인 전에는 없음 */
  myName?: string | null;
  /** 로그인 뒤: 서버에 저장한다. 로그인 전: 이 휴대폰에 저장한다 */
  server?: boolean;
}) {
  // 이 화면에서 누른 재료. 치우면 목록에서 빠지지만, 화면을 떠날 때까지 행을 남겨 결과를 보여 준다 (null: 되돌림)
  const [touched, setTouched] = useState<Record<string, { item: ViewItem; result: ClearAction | null }>>({});
  // 먼저 key 로 줄 세워, 기한과 남긴 시각이 같은 재료도 누를 때 자리가 바뀌지 않게 한다
  const rows = sortByExpiry(
    [
      ...groupItems(items, today).soon.filter((item) => !touched[item.key]),
      ...Object.values(touched).map((t) => t.item),
    ].sort((a, b) => (a.key < b.key ? -1 : 1)),
  );
  const [toast, setToast] = useToast<{ text: string; undo?: () => void }>();
  const closeToast = useCallback(() => setToast(null), [setToast]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  // 다른 화면으로 가서 이 화면이 숨겨지면 재료 시트를 닫은 것으로 한다. 돌아왔을 때 시트가 다시 뜨지 않게
  useEffect(() => () => setOpenKey(null), []);
  const openItem = openKey ? rows.find((item) => item.key === openKey) : undefined;

  // 다른 화면에 갔다 와도 이 화면은 그대로 남아 있다(Activity). 떠날 때 비워서 다음에 열면 치운 행이 없게 한다
  useEffect(
    () => () => {
      setTouched({});
      setToast(null);
      setOpenKey(null);
    },
    [setToast],
  );

  function setResult(item: ViewItem, result: ClearAction | null) {
    setTouched((prev) => ({ ...prev, [item.key]: { item, result } }));
  }

  async function clear(item: ViewItem, action: ClearAction) {
    setResult(item, action);
    if (await clearItem(item.key, action, server)) {
      setToast({ text: clearedText(item, action, server), undo: () => void undo(item, action) });
    } else {
      setResult(item, null);
      setToast({ text: "저장하지 못했어요. 다시 눌러 주세요" });
    }
  }

  async function undo(item: ViewItem, action: ClearAction) {
    setResult(item, null);
    if (!(await undoClearItem(item.key, action, server))) {
      setResult(item, action);
      setToast({ text: "되돌리지 못했어요" });
    }
  }

  const allDone = rows.every((item) => touched[item.key]?.result);

  return (
    <div className="flex flex-1 flex-col">
      {allDone ? (
        // 다 치움 (Figma S3 다 정함)
        <EmptyState
          testId="decide-done"
          face="fresh"
          title="모두 치웠어요"
          description="지금은 곧 기한이 끝나는 재료가 없어요"
          action={
            <Link href="/" className={button("tonal", "md")}>
              냉장고로
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-2 px-4 pt-2 pb-8">
          <p className="text-body-2 text-font-gray-700">유통기한이 7일 안 남은 재료예요</p>
          <ul data-testid="decide-list" className="flex flex-col">
            {rows.map((item) => {
              const result = touched[item.key]?.result;
              const madeOn = formatKoreanDay(todayKst(new Date(item.created_at)));
              return (
                <li key={item.key} className="flex min-h-14 items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setOpenKey(item.key)}
                        disabled={!!result}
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
                          ? `${subject(myName)} 방금 치움`
                          : "방금 치움"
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
                      <button type="button" onClick={() => void clear(item, "discard")} className={button("secondary", "sm")}>
                        버렸어요
                      </button>
                      <button type="button" onClick={() => void clear(item, "used_up")} className={button("tonal", "sm")}>
                        다 썼어요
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
          guest={!server}
          onClose={() => setOpenKey(null)}
          onAction={(action) => void clear(openItem, action)}
        />
      )}

      {toast && <Toast key={toast.id} text={toast.text} onClose={closeToast} onAction={toast.undo} />}
    </div>
  );
}
