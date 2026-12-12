"use client";

import Link from "next/link";
import { formatShort } from "@/lib/dates";
import { type ViewItem, isExpired } from "@/lib/inventory";

export type ItemActions = {
  onDecide: (key: string, decision: "use" | "discard") => void;
  onFinish: (key: string) => void;
};

// "결정이 필요해요"·"할 일" 묶음 (slices.md S3·S4, decisions.md D9·D10·D11·D12)
// 구분 버튼과 상관없이 늘 보인다. 재료가 없으면 묶음을 숨긴다.
// actions 가 없으면 버튼 없이 보기만 한다 (로그인 뒤 서버 저장은 S7).
export function DecisionGroups({
  decide,
  todo,
  today,
  actions,
  editHref,
}: {
  decide: ViewItem[];
  todo: ViewItem[];
  today: string;
  actions?: ItemActions;
  editHref?: (key: string) => string; // 로그인 뒤에만 "고치기" (S12)
}) {
  return (
    <>
      {decide.length > 0 && (
        <section data-testid="decide-group" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">결정이 필요해요</h2>
          <ul className="divide-y rounded border border-amber-300 bg-amber-50">
            {decide.map((item) => (
              <li key={item.key} className="flex flex-col gap-2 px-3 py-2">
                <div className="flex justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{item.name}</span>
                    {editHref && <EditLink href={editHref(item.key)} />}
                  </span>
                  <span className="text-sm text-gray-600">
                    {item.storage} · {formatShort(item.expires_on!)}까지
                    {isExpired(item, today) && (
                      <span className="ml-1 font-semibold text-red-600">유통기한 지남</span>
                    )}
                  </span>
                </div>
                {actions && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => actions.onDecide(item.key, "use")}
                      className="flex-1 rounded bg-black px-3 py-2 text-sm text-white"
                    >
                      이번 주에 쓰기
                    </button>
                    <button
                      type="button"
                      onClick={() => actions.onDecide(item.key, "discard")}
                      className="flex-1 rounded border border-gray-400 px-3 py-2 text-sm"
                    >
                      버리기
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {todo.length > 0 && (
        <section data-testid="todo-group" className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">할 일</h2>
          <ul className="divide-y rounded border border-gray-200">
            {todo.map((item) => (
              <li key={item.key} className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="flex flex-col">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{item.name}</span>
                    {editHref && <EditLink href={editHref(item.key)} />}
                  </span>
                  <span className="text-sm text-gray-600">
                    {item.decidedByName ? `${item.decidedByName}님이 ` : ""}
                    {item.decision === "use"
                      ? `쓰기로 정함 · ${formatShort(item.use_by!)}까지`
                      : "버리기로 정함"}
                  </span>
                </div>
                {actions && (
                  <button
                    type="button"
                    onClick={() => actions.onFinish(item.key)}
                    className="shrink-0 rounded bg-black px-3 py-2 text-sm text-white"
                  >
                    {item.decision === "use" ? "꺼냈어요" : "버렸어요"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

// 재료 고치기 화면으로 가는 링크 (S12)
export function EditLink({ href }: { href: string }) {
  return (
    <Link href={href} className="text-xs text-gray-500 underline">
      고치기
    </Link>
  );
}
