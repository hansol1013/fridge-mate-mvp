"use client";

import { useState, useTransition } from "react";
import { ConfirmModal } from "@/app/components";
import { object } from "@/lib/korean";
import type { Member } from "@/lib/household";
import { badge, button, errorText } from "@/app/ui";
import { removeMember } from "./manage-actions";

// 구성원 목록 + 내보내기 (slices.md S21, Figma S21-1 기본 27:1056)
// 확인 창은 Figma에 없어 "가구에서 나갈까요?"(S21-2) 모양을 따른다. 문구 [가정] (2026-12-19 사용자: 남긴 재료도 지운다)
export function MemberList({
  members,
  meId,
  householdName,
}: {
  members: Member[];
  meId: string;
  householdName: string;
}) {
  const [target, setTarget] = useState<Member | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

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
      <ul data-testid="member-list" className="divide-y divide-border-gray-100">
        {members.map((m) => (
          <li key={m.id} className="flex min-h-14 items-center gap-2 py-2 text-body-1 text-font-gray-900">
            <span className="min-w-0 flex-1 truncate">
              {m.name}
              {m.id === meId && <span className={`ml-2 ${badge}`}>나</span>}
            </span>
            {m.id !== meId && (
              <button
                type="button"
                data-testid="remove-member"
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
          description={`내보내면 ${target.name}님은 ${householdName} 냉장고를 더 볼 수 없어요. ${target.name}님이 남긴 재료도 가족 냉장고에서 사라져요.`}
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
