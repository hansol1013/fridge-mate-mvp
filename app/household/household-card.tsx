"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Member } from "@/lib/household";
import { Icon } from "@/app/components";
import { button, card, focusRing, listRow } from "@/app/ui";
import { InviteSheet, type InviteInfo } from "./invite-sheet";
import { MemberList } from "./member-list";

// 우리 집(S21-1) 가구 카드 (Figma 27:1056, 2026-12-23 사용자 2안).
// 평소에는 이름만 보이고, 가구 이름 고치기와 내보내기는 "관리"를 눌러야 나온다
export function HouseholdCard({
  members,
  meId,
  householdName,
  invite,
}: {
  members: Member[];
  meId: string;
  householdName: string;
  invite: InviteInfo;
}) {
  const [managing, setManaging] = useState(false);
  const [inviting, setInviting] = useState(false);

  // 다른 탭으로 가면 화면이 지워지지 않고 숨는다. 돌아왔을 때 관리 중이거나 창이 열린 채로 남지 않게 한다
  useEffect(
    () => () => {
      setManaging(false);
      setInviting(false);
    },
    [],
  );

  return (
    <div className={`${card} flex flex-col gap-2 p-4`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-label-l font-semibold text-font-gray-900">구성원 {members.length}명</h3>
        <button
          type="button"
          data-testid="manage-toggle"
          aria-label={managing ? "가구 관리 완료" : "가구 관리"}
          onClick={() => setManaging(!managing)}
          className={`-my-3 -mr-2 min-h-11 min-w-11 rounded-8 px-2 text-label-m font-semibold text-primary-800 ${focusRing}`}
        >
          {managing ? "완료" : "관리"}
        </button>
      </div>

      <MemberList members={members} meId={meId} householdName={householdName} managing={managing} />

      {managing && (
        <Link
          href="/household/name"
          data-testid="household-name"
          className={`${listRow} text-body-1 text-font-gray-900 ${focusRing}`}
        >
          가구 이름 고치기
          <Icon name="chevron_right" className="text-icon-gray-600" />
        </Link>
      )}

      {!managing && (
        <button
          type="button"
          data-testid="invite-open"
          aria-haspopup="dialog"
          onClick={() => setInviting(true)}
          className={button("tonal", "md", "w-full")}
        >
          가족 초대하기
        </button>
      )}

      {inviting && <InviteSheet invite={invite} onClose={() => setInviting(false)} />}
    </div>
  );
}
