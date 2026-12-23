"use client";

import { useState, useTransition } from "react";
import { BottomCta, ConfirmModal, InfoBox, PageIntro } from "@/app/components";
import { button, errorText, helperText } from "@/app/ui";
import { toward } from "@/lib/korean";
import { moveHousehold } from "./join-actions";

// ⑤ 혼자 쓰는 가구가 있을 때: 초대받은 가구로 옮기기 (2026-12-22 사용자: 재료는 그때 고른다)
// Figma S9 옮길까요? 226:2653 · 재료 두고 가기 확인 226:2919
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
      <div className="flex flex-col gap-8 px-4 pt-2 pb-8">
        <PageIntro title={`${toward(householdName)} 옮길까요?`}>
          앞으로 {householdName} 냉장고를 함께 써요. 지금 혼자 쓰는 {myHouseholdName} 가구는 없어져요.
        </PageIntro>
        {things && (
          <>
            <InfoBox testId="move-remaining">
              <p className="text-label-m font-semibold text-font-gray-700">{myHouseholdName}에 남은 것</p>
              <dl className="flex flex-col gap-3">
                {itemCount > 0 && <Remaining label="재료" count={itemCount} />}
                {shoppingCount > 0 && <Remaining label="살 것" count={shoppingCount} />}
              </dl>
            </InfoBox>
            <div className={`flex flex-col gap-2 ${helperText}`}>
              <p>가져가기: {householdName} 냉장고와 살 것에 함께 넣어요</p>
              <p>두고 가기: 남은 것을 지우고 옮겨요</p>
            </div>
          </>
        )}
        {error && !confirming && <p role="alert" className={errorText}>{error}</p>}
      </div>
      <BottomCta>
        {/* 버튼이 두 개면 한 줄에 나란히 (2026-12-23 사용자) */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => move(true)}
            disabled={pending}
            className={button("primary", "md", "flex-1")}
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
              className={button("secondary", "md", "flex-1")}
            >
              두고 가기
            </button>
          )}
        </div>
      </BottomCta>

      {confirming && (
        <ConfirmModal
          testId="move-discard-confirm"
          title={itemCount > 0 ? "재료를 두고 갈까요?" : "살 것을 두고 갈까요?"}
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

function Remaining({ label, count }: { label: string; count: number }) {
  return (
    <div className="flex items-center justify-between text-font-gray-900">
      <dt className="text-body-1">{label}</dt>
      <dd className="text-label-l font-semibold">{count}개</dd>
    </div>
  );
}
