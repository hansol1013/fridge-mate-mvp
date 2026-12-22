"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { type PushState, isIOS, isStandalone, readPushState, subscribePush, toSaved } from "@/lib/push";
import { button, errorText, helperText } from "@/app/ui";
import { deletePushSubscription, savePushSubscription, sendTestPush } from "./actions";

const noSubscribe = () => () => {};

// 알림 받기 설정 (slices.md S10 `/setup/notifications`). 기능 확인용 단순한 화면.
// 상태: ① 아이폰 홈 화면 추가 안내 ② 허용 전 ③ 허용됨 ④ 거절됨 ⑤ 지원 안 함 (⑥ 로그인 안 함은 page.tsx)
export function NotificationSetup({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<PushState>("checking");
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  // 안드로이드 등에서 브라우저로 열었으면 홈 화면 추가 방법도 보여 준다 (냉장고의 안내 카드에서 온 경우, S10)
  const showAndroidGuide = useSyncExternalStore(noSubscribe, () => !isIOS() && !isStandalone(), () => false);

  useEffect(() => {
    let alive = true;
    readPushState(true, publicKey)
      .then(async (result) => {
        // 이미 허용된 기기는 서버에도 저장돼 있게 맞춘다 (같은 기기면 덮어쓴다)
        const saved = result.sub ? toSaved(result.sub) : null;
        if (saved) await savePushSubscription(saved);
        if (alive) {
          setState(result.state);
          setSub(result.sub);
        }
      })
      .catch(() => alive && setState("unsupported"));
    return () => {
      alive = false;
    };
  }, [publicKey]);

  async function turnOn() {
    setPending(true);
    setError(null);
    try {
      const result = await subscribePush(publicKey);
      if (result.sub) {
        const saved = toSaved(result.sub);
        if (!saved || !(await savePushSubscription(saved))) {
          await result.sub.unsubscribe();
          setError("저장하지 못했어요. 다시 시도해 주세요.");
          setPending(false);
          return;
        }
      }
      setState(result.state);
      setSub(result.sub);
    } catch (e) {
      // 원인을 알 수 있게 오류 이름을 함께 보여 준다 (예: NotAllowedError, InvalidAccessError)
      const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      setError(`알림을 켜지 못했어요. 다시 시도해 주세요. (${detail})`);
    }
    setPending(false);
  }

  // 시험 알림 (S15): 내 기기로, 우리 가구의 곧 기한이 끝나는 재료 수로 보낸다
  async function sendTest() {
    setPending(true);
    setError(null);
    setTestResult(null);
    try {
      const result = await sendTestPush();
      if (!result.ok) setError(result.error);
      else if (result.count === 0) setTestResult("곧 기한이 끝나는 재료가 없어서 보내지 않았어요");
      else if (result.sent === 0) setError(`보내지 못했어요. 알림을 껐다가 다시 켜 주세요. (${result.status})`);
      else setTestResult(`"곧 기한이 끝나는 재료가 ${result.count}개 있어요" 알림을 보냈어요`);
    } catch {
      setError("보내지 못했어요. 다시 시도해 주세요.");
    }
    setPending(false);
  }

  async function turnOff() {
    if (!sub) return;
    setPending(true);
    setError(null);
    const ok = await deletePushSubscription(sub.endpoint);
    if (ok) {
      await sub.unsubscribe();
      setSub(null);
      setState("default");
    } else {
      setError("알림을 끄지 못했어요. 다시 시도해 주세요.");
    }
    setPending(false);
  }

  return (
    <section data-testid="notify-setup" data-state={state} className="flex flex-col gap-4 pt-2">
      <p className="text-body-1 text-font-gray-900">
        금요일 밤 8시에 &quot;곧 기한이 끝나는 재료가 N개 있어요&quot; 알림을 한 번 보내드려요.
      </p>

      {state === "checking" && <p className={helperText}>확인 중…</p>}

      {state === "ios-guide" && (
        <div className="flex flex-col gap-2">
          <p className="text-body-1 font-semibold text-font-gray-900">아이폰은 홈 화면에 추가해야 알림을 받아요</p>
          <ol className="list-decimal pl-5 text-body-2 text-font-gray-700">
            <li>Safari 아래쪽 공유 버튼(네모에 위 화살표)을 눌러요.</li>
            <li>&quot;홈 화면에 추가&quot;를 누르고, 오른쪽 위 &quot;추가&quot;를 눌러요.</li>
            <li>홈 화면에 생긴 &quot;냉장고 메이트&quot;를 눌러 열어요.</li>
            <li>열린 앱에서 다시 이 화면(알림 받기)으로 와서 &quot;알림 받기&quot;를 눌러요.</li>
          </ol>
          <p className={helperText}>iOS 16.4 이상에서 받을 수 있어요.</p>
        </div>
      )}

      {showAndroidGuide && (
        <div data-testid="home-screen-guide" className="flex flex-col gap-2">
          <p className="text-body-1 font-semibold text-font-gray-900">홈 화면에 추가하기</p>
          <ol className="list-decimal pl-5 text-body-2 text-font-gray-700">
            <li>크롬 오른쪽 위 점 세 개(⋮) 메뉴를 눌러요.</li>
            <li>&quot;홈 화면에 추가&quot;(또는 &quot;앱 설치&quot;)를 누르고 &quot;추가&quot;를 눌러요.</li>
            <li>홈 화면에 생긴 &quot;냉장고 메이트&quot;로 열면 앱처럼 바로 열려요.</li>
          </ol>
        </div>
      )}

      {state === "default" && (
        <button type="button" disabled={pending} onClick={() => void turnOn()} className={button("primary", "md", "w-full")}>
          {pending ? "켜는 중…" : "알림 받기"}
        </button>
      )}

      {state === "granted" && (
        <div className="flex flex-col gap-3">
          <p data-testid="notify-granted" className="text-body-1 font-semibold text-primary-800">
            알림을 받을 수 있어요
          </p>
          <button type="button" disabled={pending} onClick={() => void sendTest()} className={button("primary", "md", "w-full")}>
            지금 시험 알림 보내기
          </button>
          {testResult && <p data-testid="test-result" className={helperText}>{testResult}</p>}
          <button type="button" disabled={pending} onClick={() => void turnOff()} className={button("secondary", "sm", "self-start")}>
            알림 끄기
          </button>
        </div>
      )}

      {state === "denied" && (
        <div className="flex flex-col gap-2">
          <p className="text-body-1 font-semibold text-font-gray-900">알림을 거절했어요</p>
          <p className={helperText}>다시 받으려면 설정에서 켜 주세요.</p>
          <ul className="list-disc pl-5 text-body-2 text-font-gray-700">
            <li>안드로이드 크롬: 주소창 왼쪽 아이콘 → 권한(사이트 설정) → 알림 → 허용</li>
            <li>아이폰(홈 화면 앱): 설정 → 알림 → 냉장고 메이트 → 알림 허용</li>
          </ul>
          <p className={helperText}>바꾼 뒤 이 화면을 새로 열어 주세요.</p>
        </div>
      )}

      {state === "unsupported" && (
        <p className="text-body-1 text-font-gray-900">이 브라우저는 알림을 지원하지 않아요. 크롬이나 Safari에서 열어 주세요.</p>
      )}

      {state === "no-key" && <p className={errorText}>알림 키가 아직 설정되지 않았어요 (NEXT_PUBLIC_VAPID_PUBLIC_KEY).</p>}

      {error && <p className={errorText}>{error}</p>}
    </section>
  );
}
