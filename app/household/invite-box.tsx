"use client";

import { useState, useTransition } from "react";
import { createInvite } from "./invite-actions";
import { button, errorText } from "@/app/ui";

// 초대 링크 상태 (slices.md S8)
// ① 링크 없음 ② 링크 있음 ③ 복사됨 ④ 만료됨(다시 만들기)
export function InviteBox({
  url,
  expiresLabel,
  expired,
}: {
  url: string | null;
  expiresLabel: string | null;
  expired: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  function make() {
    setFailed(false);
    startTransition(async () => {
      let ok = false;
      try {
        ok = await createInvite();
      } catch {
        // 네트워크 오류도 실패로 보여 준다
      }
      if (!ok) setFailed(true);
    });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const makeButton = (label: string) => (
    <button
      type="button"
      onClick={make}
      disabled={pending}
      className={button("tonal", "md", "w-full")}
    >
      {pending ? "만드는 중…" : label}
    </button>
  );

  return (
    <div className="flex flex-col gap-3 rounded-12 bg-background-gray-50 p-4">
      {!url ? (
        // ① 링크 없음
        makeButton("초대 링크 만들기")
      ) : expired ? (
        // ④ 만료됨
        <>
          <p data-testid="invite-expired" className={errorText}>
            링크가 만료됐어요
          </p>
          {makeButton("다시 만들기")}
        </>
      ) : (
        // ② 링크 있음 / ③ 복사됨
        <>
          <div className="flex flex-col gap-1">
            <input
              data-testid="invite-url"
              readOnly
              aria-label="초대 링크"
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              className="truncate bg-transparent text-body-2 text-font-gray-700 focus:outline-none"
            />
            <p className="text-caption-1 text-font-gray-700">{expiresLabel}까지 쓸 수 있어요</p>
          </div>
          <button
            type="button"
            onClick={copy}
            className={button("tonal", "md", "w-full")}
          >
            {copied ? "복사됨" : "링크 복사"}
          </button>
          <p className="text-caption-1 text-font-gray-700">카카오톡 등으로 함께 쓸 사람에게 보내 주세요.</p>
        </>
      )}
      {failed && <p className={errorText}>링크를 만들지 못했어요. 다시 해 주세요.</p>}
    </div>
  );
}
