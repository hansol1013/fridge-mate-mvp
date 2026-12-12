"use client";

import { useState, useTransition } from "react";
import type { ViewItem } from "@/lib/inventory";
import { InventoryView } from "./inventory-view";
import { Notice } from "./notice";
import { button } from "./ui";
import { decideServerItem, finishServerItem } from "./item-actions";

type Op = { kind: "decide"; key: string; decision: "use" | "discard" } | { kind: "finish"; key: string };

// 로그인 뒤 목록: 버튼을 누르면 서버에 저장한다 (slices.md S7)
// ⑤ 저장 실패 → "저장하지 못했어요 · 다시 시도"
export function ServerInventory({ items, today }: { items: ViewItem[]; today: string }) {
  const [failedOp, setFailedOp] = useState<Op | null>(null);
  const [pending, startTransition] = useTransition();

  function run(op: Op) {
    setFailedOp(null);
    startTransition(async () => {
      let ok = false;
      try {
        ok =
          op.kind === "decide"
            ? await decideServerItem(op.key, op.decision)
            : await finishServerItem(op.key);
      } catch {
        // 네트워크 오류도 실패로 보여 준다
      }
      if (!ok) setFailedOp(op);
    });
  }

  return (
    <div className={`flex flex-col gap-4 ${pending ? "opacity-60" : ""}`}>
      {failedOp && (
        <Notice
          tone="error"
          testId="save-failed"
          action={
            <button type="button" onClick={() => run(failedOp)} className={button("secondary", "sm")}>
              다시 시도
            </button>
          }
        >
          저장하지 못했어요
        </Notice>
      )}
      <InventoryView
        items={items}
        today={today}
        editHref={(key) => `/items/${key}/edit`}
        actions={{
          onDecide: (key, decision) => run({ kind: "decide", key, decision }),
          onFinish: (key) => run({ kind: "finish", key }),
        }}
      />
    </div>
  );
}
