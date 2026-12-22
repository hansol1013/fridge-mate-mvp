"use client";

import { useActionState, useCallback, useState, useTransition } from "react";
import { BottomCta, ConfirmModal, Icon } from "@/app/components";
import { signOut } from "@/app/auth-actions";
import { Toast } from "@/app/toast";
import { button, errorText, fieldLabel, helperText, input, listRow } from "@/app/ui";
import { type NameState, deleteAccount, leaveHousehold, renameMe } from "@/app/household/manage-actions";

type Confirm = "leave" | "delete" | null;

const row = `${listRow} w-full text-left text-body-1 text-font-gray-900`;

export function AccountView({
  displayName,
  email,
  householdName,
  alone,
}: {
  displayName: string;
  email: string | null;
  householdName: string;
  alone: boolean;
}) {
  const [state, action, saving] = useActionState<NameState, FormData>(renameMe, { value: displayName });
  const [value, setValue] = useState(displayName);
  // 저장하면 "이름을 저장했어요" 토스트. 닫은 저장 시각을 기억한다
  const [dismissed, setDismissed] = useState<number | undefined>(undefined);
  const closeToast = useCallback(() => setDismissed(state.saved), [state.saved]);
  const showToast = state.saved !== undefined && state.saved !== dismissed;
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const unchanged = value.trim() === displayName || !value.trim();

  function close() {
    setConfirm(null);
    setFailed(null);
  }

  function run() {
    startTransition(async () => {
      if (confirm === "leave") {
        const result = await leaveHousehold();
        setFailed(result === "last_member" ? "마지막 구성원은 나갈 수 없어요." : "나가지 못했어요. 다시 해 주세요.");
      } else if (confirm === "delete") {
        await deleteAccount();
        setFailed("탈퇴하지 못했어요. 다시 해 주세요.");
      }
    });
  }

  return (
    <form action={action} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-2 pb-8">
        <section className="flex flex-col gap-1">
          <label className="flex flex-col gap-1">
            <span className={fieldLabel}>내 이름</span>
            <input
              name="name"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              maxLength={30}
              className={input}
            />
          </label>
          {email && <p className={helperText}>{email} 으로 로그인했어요</p>}
          {state.error && <p className={errorText}>{state.error}</p>}
        </section>

        <section className="flex flex-col gap-1">
          <h2 className="text-tutie-3 font-semibold text-font-gray-900">계정</h2>
          <button
            type="button"
            data-testid="leave-household"
            disabled={alone}
            onClick={() => setConfirm("leave")}
            className={`${row} disabled:text-font-gray-400`}
          >
            가구에서 나가기
            <Icon name="chevron_right" className={alone ? "text-icon-gray-400" : "text-icon-gray-600"} />
          </button>
          {/* 마지막 한 명은 나갈 수 없다 (D19, Figma S21-2 혼자 50:2301) */}
          {alone && (
            <p data-testid="last-member" className="text-caption-1 text-font-gray-700">
              마지막 구성원은 나갈 수 없어요. 다른 가구로 옮기려면 받은 초대 링크를 열고, 그만 쓰려면 회원 탈퇴를 해 주세요
            </p>
          )}
          <button type="submit" formAction={signOut} formNoValidate className={row}>
            로그아웃
            <Icon name="chevron_right" className="text-icon-gray-600" />
          </button>
          <button
            type="button"
            data-testid="delete-account"
            onClick={() => setConfirm("delete")}
            className={row}
          >
            회원 탈퇴
            <Icon name="chevron_right" className="text-icon-gray-600" />
          </button>
        </section>
      </div>

      <BottomCta>
        <button type="submit" disabled={saving || unchanged} className={button("primary", "md", "w-full")}>
          {saving ? "저장 중…" : "이름 저장하기"}
        </button>
      </BottomCta>

      {showToast && <Toast text="이름을 저장했어요" onClose={closeToast} />}

      {confirm === "leave" && (
        <ConfirmModal
          testId="leave-confirm"
          title="가구에서 나갈까요?"
          description={`나가면 ${householdName} 냉장고를 더 볼 수 없어요. 내가 남긴 재료는 가구에 남아요.`}
        >
          <button type="button" onClick={close} disabled={pending} className={button("secondary", "md", "flex-1")}>
            취소
          </button>
          <button type="button" onClick={run} disabled={pending} className={button("danger", "md", "flex-1")}>
            {pending ? "나가는 중…" : "나가기"}
          </button>
          {failed && <p className={`basis-full ${errorText}`}>{failed}</p>}
        </ConfirmModal>
      )}

      {confirm === "delete" && (
        // 문구: slices.md S21 (2026-12-19 사용자: 남긴 재료도 지운다) [가정 문구]
        <ConfirmModal
          testId="delete-confirm"
          title="회원 탈퇴할까요?"
          description="탈퇴하면 내 계정이 지워지고 되돌릴 수 없어요. 남긴 재료도 가족 냉장고에서 사라져요."
        >
          <button type="button" onClick={close} disabled={pending} className={button("secondary", "md", "flex-1")}>
            취소
          </button>
          <button type="button" onClick={run} disabled={pending} className={button("danger", "md", "flex-1")}>
            {pending ? "탈퇴하는 중…" : "탈퇴하기"}
          </button>
          {failed && <p className={`basis-full ${errorText}`}>{failed}</p>}
        </ConfirmModal>
      )}
    </form>
  );
}
