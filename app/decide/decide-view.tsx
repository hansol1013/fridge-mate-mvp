"use client";

import Link from "next/link";
import { useState } from "react";
import { formatKoreanDay, todayKst } from "@/lib/dates";
import { type ViewItem, groupItems } from "@/lib/inventory";
import { DDay, EmptyState } from "../components";
import { Toast } from "../toast";
import { badge, button } from "../ui";

// 결정할 재료 (Figma S-17, slices.md S3·S4, decisions.md D9·D11·D12 2026-12-15)
// 결정할 재료를 유통기한 빠른 순으로 한 목록에 보여 준다. 모든 행이 같은 모양이다.
// 정하면 끝: 버튼 대신 결과 꼬리표 + 정한 사람. 다음에 열면 정한 행은 없다.
// 기한 지난 재료도 [버리기][쓰기] 둘 다 고른다 (2026-12-15 사용자).

type Decision = "use" | "discard";

/** 받침이 있으면 "이", 없으면 "가" ("한솔이", "엄마가") */
function subject(name: string) {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${name}이(가)`;
  return code % 28 === 0 ? `${name}가` : `${name}이`;
}

export function DecideView({
  items,
  today,
  myName,
  onDecide,
  onUndo,
}: {
  items: ViewItem[];
  today: string;
  /** 정한 사람 이름 (로그인 뒤). 로그인 전에는 없음 */
  myName?: string | null;
  /** 저장. 실패하면 false */
  onDecide: (key: string, decision: Decision) => boolean | Promise<boolean>;
  /** 되돌리기. 없으면 토스트에 되돌리기를 보여 주지 않는다 */
  onUndo?: (key: string) => void;
}) {
  // 화면을 연 순간의 결정할 재료. 정한 행도 이 화면에서는 남겨 결과를 보여 준다.
  const [rows] = useState(() => groupItems(items, today).decide);
  const [results, setResults] = useState<Record<string, Decision>>({});
  const [toast, setToast] = useState<{ key: string; text: string; failed?: boolean } | null>(null);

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
                      <span className="text-body-1 font-semibold text-font-gray-900">{item.name}</span>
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
                        result === "use" ? "bg-primary-50 text-primary-800" : "bg-background-gray-100 text-font-gray-700"
                      }`}
                    >
                      {result === "use" ? "쓰기로 정함" : "버리기로 정함"}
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

      {toast && (
        <Toast
          text={toast.text}
          onClose={() => setToast(null)}
          onAction={!toast.failed && onUndo ? () => undo(toast.key) : undefined}
        />
      )}
    </div>
  );
}
