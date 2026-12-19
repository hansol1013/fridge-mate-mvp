"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { type PushState, readPushState, subscribePush, toSaved } from "@/lib/push";
import { deletePushSubscription, savePushSubscription } from "@/app/setup/notifications/actions";
import { NOTICE_SYMBOL, errorText, helperText, notice, noticeMark, textLink } from "@/app/ui";

// 우리 집(S21-1) "설정 > 금요일 밤에 알려 주기" 스위치 (slices.md S10·S15, Figma 50:2117).
// 켜면 알림 허용 → 이 기기 등록, 끄면 등록 삭제. 시험 알림과 홈 화면 추가 안내는 /setup/notifications 에 있다.
export function NotifySetting({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<PushState>("checking");
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    readPushState(true, publicKey)
      .then((result) => {
        if (!alive) return;
        setState(result.state);
        setSub(result.sub);
      })
      .catch(() => alive && setState("unsupported"));
    return () => {
      alive = false;
    };
  }, [publicKey]);

  const on = state === "granted" && sub !== null;
  const canToggle = state === "default" || state === "granted";

  async function toggle() {
    setPending(true);
    setError(null);
    try {
      if (on && sub) {
        if (!(await deletePushSubscription(sub.endpoint))) throw new Error("delete");
        await sub.unsubscribe();
        setSub(null);
        setState("default");
      } else {
        const result = await subscribePush(publicKey);
        if (result.sub) {
          const saved = toSaved(result.sub);
          if (!saved || !(await savePushSubscription(saved))) {
            await result.sub.unsubscribe();
            throw new Error("save");
          }
        }
        setState(result.state);
        setSub(result.sub);
      }
    } catch {
      setError(on ? "알림을 끄지 못했어요. 다시 시도해 주세요." : "알림을 켜지 못했어요. 다시 시도해 주세요.");
    }
    setPending(false);
  }

  return (
    <div data-testid="notify-setting" data-state={state} className="flex flex-col gap-2">
      <div className="flex min-h-14 items-center justify-between gap-3">
        <span id="notify-label" className="text-body-1 text-font-gray-900">
          금요일 밤에 알려 주기
        </span>
        <span className="flex items-center gap-2">
          <span className={helperText}>{state === "checking" ? "" : on ? "켜짐" : "꺼짐"}</span>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby="notify-label"
            disabled={!canToggle || pending}
            onClick={() => void toggle()}
            className={`relative h-7 w-12 rounded-20 transition-colors disabled:opacity-50 ${
              on ? "bg-primary-800" : "bg-gray-300"
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-20 bg-background-gray-0 shadow transition-all ${
                on ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </span>
      </div>

      {state === "denied" && (
        <p className={notice("warning")}>
          <span className={noticeMark("warning")} aria-hidden>
            {NOTICE_SYMBOL.warning}
          </span>
          알림이 막혀 있어요. 휴대폰 설정 &gt; 브라우저 &gt; 알림에서 이 사이트를 허용해 주세요
        </p>
      )}
      {state === "ios-guide" && (
        <p className={helperText}>
          아이폰은 홈 화면에 추가한 앱에서만 알림을 받아요.{" "}
          <Link href="/setup/notifications" className={textLink}>
            추가하는 방법 보기
          </Link>
        </p>
      )}
      {state === "unsupported" && <p className={helperText}>이 브라우저는 알림을 지원하지 않아요.</p>}
      {state === "no-key" && <p className={errorText}>알림 키가 아직 설정되지 않았어요.</p>}
      {error && <p className={errorText}>{error}</p>}

      {on && (
        <Link href="/setup/notifications" data-testid="notify-test-link" className={`${textLink} self-start text-body-2`}>
          시험 알림 보내기
        </Link>
      )}
    </div>
  );
}
