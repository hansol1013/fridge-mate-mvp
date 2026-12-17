"use client";

import { useCallback, useState } from "react";
import { Icon } from "./components";
import { Toast } from "./toast";
import { tabItem } from "./ui";

// 아직 화면이 없는 탭(요리 · 살 것): 모양은 다른 탭과 같고, 누르면 "곧 만들어요" 토스트 (2026-12-17 사용자)
export function SoonTab({ label, icon }: { label: string; icon: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={tabItem(false)}>
        <Icon name={icon} />
        {label}
        <span className="sr-only">(준비 중)</span>
      </button>
      {open && <Toast text={`${label} 화면은 곧 만들어요`} onClose={close} />}
    </>
  );
}
