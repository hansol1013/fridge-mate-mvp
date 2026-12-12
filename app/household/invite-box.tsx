"use client";

import { useState, useTransition } from "react";
import { createInvite } from "./invite-actions";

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
      className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
    >
      {pending ? "만드는 중…" : label}
    </button>
  );

  return (
    <div className="flex flex-col gap-2">
      {!url ? (
        // ① 링크 없음
        makeButton("초대 링크 만들기")
      ) : expired ? (
        // ④ 만료됨
        <>
          <p data-testid="invite-expired" className="text-sm text-red-700">
            링크가 만료됐어요
          </p>
          {makeButton("다시 만들기")}
        </>
      ) : (
        // ② 링크 있음 / ③ 복사됨
        <>
          <input
            data-testid="invite-url"
            readOnly
            value={url}
            onFocus={(e) => e.currentTarget.select()}
            className="rounded border border-gray-300 px-3 py-2 text-sm"
          />
          <p className="text-sm text-gray-600">{expiresLabel}까지 쓸 수 있어요</p>
          <button
            type="button"
            onClick={copy}
            className="rounded bg-black px-4 py-3 text-white"
          >
            {copied ? "복사됨" : "복사"}
          </button>
          <p className="text-xs text-gray-500">카카오톡 등으로 함께 쓸 사람에게 보내 주세요.</p>
        </>
      )}
      {failed && <p className="text-sm text-red-600">링크를 만들지 못했어요. 다시 해 주세요.</p>}
    </div>
  );
}
