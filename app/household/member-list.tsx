"use client";

import { useEffect, useState, useTransition } from "react";
import { ConfirmModal } from "@/app/components";
import { object } from "@/lib/korean";
import type { Member } from "@/lib/household";
import { badge, button, errorText } from "@/app/ui";
import { removeMember } from "./manage-actions";

// 구성원 목록 + 내보내기 (slices.md S21, Figma S21-1 기본 27:1056). 내보내기는 관리 중에만 보인다 (2026-12-23 사용자)
// 확인 창: Figma S21-1 내보내기 확인 226:2948 (2026-12-19 사용자: 남긴 재료도 지운다)
export function MemberList({
  members,
  meId,
  householdName,
  managing,
}: {
  members: Member[];
  meId: string;
  householdName: string;
  managing: boolean;
}) {
  const [target, setTarget] = useState<Member | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  // 확인 창이 열린 채 다른 화면으로 갔다 오면 닫혀 있게 한다 (화면은 지워지지 않고 숨는다)
  useEffect(
    () => () => {
      setTarget(null);
      setFailed(false);
    },
    [],
  );

  function close() {
    setTarget(null);
    setFailed(false);
  }

  function confirm() {
    if (!target) return;
    startTransition(async () => {
      const ok = await removeMember(target.id);
      if (ok) close();
      else setFailed(true);
    });
  }

  return (
    <>
      <ul data-testid="member-list">
        {members.map((m) => (
          <li key={m.id} className="flex min-h-[50px] items-center gap-2 py-1 text-body-1 text-font-gray-900">
            <span className="min-w-0 flex-1 truncate">
              {m.name}
              {m.id === meId && <span className={`ml-2 ${badge}`}>나</span>}
            </span>
            {managing && m.id !== meId && (
              <button
                type="button"
                data-testid="remove-member"
                aria-label={`${m.name} 내보내기`}
                onClick={() => setTarget(m)}
                className={button("dangerOutline", "sm")}
              >
                내보내기
              </button>
            )}
          </li>
        ))}
      </ul>

      {target && (
        <ConfirmModal
          testId="remove-confirm"
          title={`${object(target.name)} 내보낼까요?`}
          description={`${target.name}님은 ${householdName} 냉장고를 더 볼 수 없고, 남긴 재료도 함께 사라져요.`}
        >
          <button type="button" onClick={close} disabled={pending} className={button("secondary", "md", "flex-1")}>
            취소
          </button>
          <button type="button" onClick={confirm} disabled={pending} className={button("danger", "md", "flex-1")}>
            {pending ? "내보내는 중…" : "내보내기"}
          </button>
          {failed && <p className={`basis-full ${errorText}`}>내보내지 못했어요. 다시 해 주세요.</p>}
        </ConfirmModal>
      )}
    </>
  );
}
