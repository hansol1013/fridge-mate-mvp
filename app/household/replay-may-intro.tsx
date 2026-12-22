"use client";

import { useRef, useState } from "react";
import { Icon } from "@/app/components";
import { MayIntro } from "@/app/may-intro";
import { listRow } from "@/app/ui";

// 우리 집(S21-1) "메이 소개 다시 보기" (2026-12-22 사용자). 로그인 전과 후 모두 보인다.
// <dialog>를 써서 뒤 화면을 막고, Esc·뒤로가기 동작으로 닫히며, 닫으면 누른 줄로 돌아온다
export function ReplayMayIntro() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        data-testid="replay-may-intro"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className={`${listRow} w-full text-left text-body-1 text-font-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700`}
      >
        메이 소개 다시 보기
        <Icon name="chevron_right" className="text-icon-gray-600" />
      </button>
      <dialog
        ref={dialog}
        aria-label="메이 소개"
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none justify-center bg-background-gray-0 p-0 open:flex md:bg-background-gray-100"
      >
        {open && (
          <div className="flex w-full max-w-md flex-col bg-background-gray-0 md:shadow-level-2">
            <MayIntro replay onDone={() => dialog.current?.close()} />
          </div>
        )}
      </dialog>
    </>
  );
}
