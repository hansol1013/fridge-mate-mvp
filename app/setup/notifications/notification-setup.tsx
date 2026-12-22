"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";
import { type PushState, isIOS, isStandalone, readPushState, subscribePush, toSaved } from "@/lib/push";
import { BottomCta, InfoBox, PageBody, PageIntro, Skeleton, StepList } from "@/app/components";
import { ToggleRow } from "@/app/toggle-row";
import { button, errorText, helperText } from "@/app/ui";
import { deletePushSubscription, savePushSubscription, sendTestPush } from "./actions";

const noSubscribe = () => () => {};

// 알림 받기 설정 (slices.md S10 `/setup/notifications`)
// Figma S10 켜기 전 226:2727 · 아이폰 안내 226:2777 · 켜짐 226:2823 · 막힘 226:2868 (2026-12-22 사용자 승인)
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

  const [title, description] = INTRO[state];

  return (
    <div data-testid="notify-setup" data-state={state} className="flex flex-1 flex-col">
      <PageBody className="gap-8">
        {state === "checking" ? (
          <Skeleton kind="rows" />
        ) : (
          <PageIntro title={title}>{description}</PageIntro>
        )}

        {(state === "default" || state === "granted") && <NotificationPreview />}

        {state === "granted" && (
          <div className="flex flex-col gap-2">
            <ToggleRow
              id="notify-setup-label"
              label="금요일 밤에 알려 주기"
              on
              disabled={pending}
              onToggle={() => void turnOff()}
            />
            {testResult && <p role="status" data-testid="test-result" className={helperText}>{testResult}</p>}
          </div>
        )}

        {state === "ios-guide" && (
          <>
            <StepList
              steps={[
                "Safari 아래쪽 공유 버튼을 눌러요",
                '"홈 화면에 추가"를 누르고 "추가"를 눌러요',
                "홈 화면에 생긴 냉장고 메이트를 열어요",
                '이 화면으로 다시 와서 "알림 받기"를 눌러요',
              ]}
            />
            <p className={helperText}>iOS 16.4 이상에서 받을 수 있어요</p>
          </>
        )}

        {state === "denied" && (
          <>
            <Guide title="안드로이드 크롬" steps={["주소창 왼쪽 아이콘을 눌러요", "권한에서 알림을 허용으로 바꿔요"]} />
            <Guide title="아이폰" steps={["설정에서 알림을 열어요", "냉장고 메이트를 누르고 알림 허용을 켜요"]} />
            <p className={helperText}>바꾼 뒤 이 화면을 새로 열어 주세요</p>
          </>
        )}

        {showAndroidGuide && state !== "checking" && (
          <div data-testid="home-screen-guide">
            <Guide
              title="홈 화면에 추가하면 앱처럼 열려요"
              steps={["크롬 오른쪽 위 점 세 개(⋮)를 눌러요", '"홈 화면에 추가"를 누르고 "추가"를 눌러요']}
            />
          </div>
        )}

        {error && <p role="alert" className={errorText}>{error}</p>}
      </PageBody>

      {state === "default" && (
        <BottomCta>
          <button type="button" disabled={pending} onClick={() => void turnOn()} className={button("primary", "md", "w-full")}>
            {pending ? "켜는 중…" : "알림 받기"}
          </button>
        </BottomCta>
      )}
      {state === "granted" && (
        <BottomCta>
          <button type="button" disabled={pending} onClick={() => void sendTest()} className={button("secondary", "md", "w-full")}>
            시험 알림 보내기
          </button>
        </BottomCta>
      )}
    </div>
  );
}

const WHEN = "곧 기한이 끝나는 재료가 있을 때만 보내요.";
const INTRO: Record<PushState, [title: string, description: string]> = {
  checking: ["", ""],
  default: ["금요일 밤에 알려드릴까요?", WHEN],
  granted: ["알림을 받고 있어요", WHEN],
  "ios-guide": ["홈 화면에 먼저 추가해 주세요", "아이폰은 홈 화면에 추가해야 알림을 받을 수 있어요."],
  denied: ["알림이 막혀 있어요", "휴대폰 설정에서 허용하면 다시 받을 수 있어요."],
  unsupported: ["이 브라우저는 알림을 지원하지 않아요", "크롬이나 Safari에서 열어 주세요."],
  "no-key": ["알림을 아직 켤 수 없어요", "알림 키가 설정되지 않았어요 (NEXT_PUBLIC_VAPID_PUBLIC_KEY)."],
};

function NotificationPreview() {
  return (
    <InfoBox testId="notify-preview">
      <p className="text-label-s font-medium text-font-gray-700">금요일 밤 8시에 이렇게 와요</p>
      <div className="flex items-center gap-3 rounded-8 bg-background-gray-0 p-3">
        {/* 알림에 실제로 나오는 앱 아이콘 */}
        <Image src="/icon-192.png" alt="" width={40} height={40} unoptimized className="rounded-8" />
        <div className="min-w-0">
          <p className="text-label-m font-semibold text-font-gray-900">냉장고 메이트</p>
          <p className="text-body-2 text-font-gray-900">곧 기한이 끝나는 재료가 3개 있어요</p>
        </div>
      </div>
    </InfoBox>
  );
}

function Guide({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-label-l font-semibold text-font-gray-900">{title}</p>
      <StepList steps={steps} />
    </div>
  );
}
