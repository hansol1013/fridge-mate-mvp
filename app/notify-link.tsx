"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { type PushState, readPushState } from "@/lib/push";
import { textLink } from "./ui";

// 냉장고(/) 위쪽: 알림을 아직 허용하지 않았으면 "알림 받기 설정" 링크 (slices.md S10)
// 허용됨이거나 이 브라우저가 알림을 지원하지 않으면 보이지 않는다.
export function NotifyLink() {
  const [state, setState] = useState<PushState>("checking");

  useEffect(() => {
    let alive = true;
    // 키 여부와 상관없이 허용 전이면 링크를 보인다
    readPushState(false, "link")
      .then((result) => alive && setState(result.state))
      .catch(() => alive && setState("unsupported"));
    return () => {
      alive = false;
    };
  }, []);

  if (state === "checking" || state === "granted" || state === "unsupported") return null;
  return (
    <Link href="/setup/notifications" data-testid="notify-link" className={`self-start text-body-2 ${textLink}`}>
      알림 받기 설정
    </Link>
  );
}
