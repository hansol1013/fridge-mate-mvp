"use client";

import { useState, useTransition } from "react";
import { BottomCta, ConfirmModal, IntroBlock } from "@/app/components";
import { button, errorText } from "@/app/ui";
import { toward } from "@/lib/korean";
import { moveHousehold } from "./join-actions";

// ⑤ 혼자 쓰는 가구가 있을 때: 초대받은 가구로 옮기기 (2026-12-22 사용자: 재료는 그때 고른다)
export function MoveForm({
  token,
  householdName,
  myHouseholdName,
  itemCount,
  shoppingCount,
}: {
  token: string;
  householdName: string;
  myHouseholdName: string;
  itemCount: number;
  shoppingCount: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const things = [itemCount > 0 && `재료 ${itemCount}개`, shoppingCount > 0 && `살 것 ${shoppingCount}개`]
    .filter(Boolean)
    .join(", ");

  function move(keepItems: boolean) {
    setError(null);
    startTransition(async () => {
      setError(await moveHousehold(token, keepItems));
    });
  }

  return (
    <div data-testid="move-question" className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-4 pb-8">
        <IntroBlock title={`${toward(householdName)} 옮길까요?`}>
          지금 혼자 쓰는 {myHouseholdName} 가구는 없어지고, 앞으로 {householdName} 냉장고를 함께 써요.
        </IntroBlock>
        {things && (
          <p className="text-body-1 text-font-gray-900">{things}가 남아 있어요. 가져갈지 두고 갈지 골라 주세요.</p>
        )}
        {error && !confirming && <p role="alert" className={errorText}>{error}</p>}
      </div>
      <BottomCta>
        <button
          type="button"
          onClick={() => move(true)}
          disabled={pending}
          className={button("primary", "md", "w-full")}
        >
          {pending && !confirming ? "옮기는 중…" : things ? "가져가기" : "옮기기"}
        </button>
        {things && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
            disabled={pending}
            className={button("secondary", "md", "w-full")}
          >
            두고 가기
          </button>
        )}
      </BottomCta>

      {confirming && (
        <ConfirmModal
          testId="move-discard-confirm"
          title="재료를 두고 갈까요?"
          description={`${things}가 지워지고 되돌릴 수 없어요.`}
        >
          <button
            type="button"
            onClick={() => {
              setError(null);
              setConfirming(false);
            }}
            disabled={pending}
            className={button("secondary", "md", "flex-1")}
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => move(false)}
            disabled={pending}
            className={button("danger", "md", "flex-1")}
          >
            {pending ? "옮기는 중…" : "지우고 옮기기"}
          </button>
          {error && <p role="alert" className={`basis-full ${errorText}`}>{error}</p>}
        </ConfirmModal>
      )}
    </div>
  );
}
