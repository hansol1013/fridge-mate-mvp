"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Logo } from "./logo";
import { MayIntro, hasSeenMayIntro } from "./may-intro";
import { button, textLink } from "./ui";

// S5-1 환영 (Figma 40:1199)
// - 앱을 열 때마다 한 번 보여 준다. 앱 안에서 냉장고 탭으로 돌아올 때는 보이지 않는다.
// - 로그인 안 함: [로그인 없이 시작] + "이미 쓰고 있나요? 로그인"
//   ([로그인 없이 시작]은 늘 재료 고르기로 — slices.md S5, Figma 05 Flow 2026-12-19)
// - 로그인 안 한 사람이 처음 열면 이 화면보다 메이 소개가 먼저 한 번 나온다 (may-intro.tsx, 2026-12-22 사용자)
// - 로그인 함: 버튼 없이 1.5초 뒤(또는 화면을 누르면) 냉장고로
//
// 깜빡임 막기: layout.tsx 의 짧은 스크립트가 "이번에 이미 봤음"이면 <html data-splash-seen> 를 붙이고,
// globals.css 가 그때 이 화면을 숨긴다. 메이 소개부터 볼 사람이면 <html data-may-first> 를 붙이고,
// 기다리는 동안(data-splash-wait) 로고 대신 불 꺼진 화면을 보여 준다 (로고가 번쩍 보였다가 소개로 바뀌지 않게).

const SEEN_KEY = "fridge-mate:splash-seen";
const AUTO_CLOSE_MS = 1500;

const noSubscribe = () => () => {};

// 이번에(이 탭을 연 뒤) 이미 봤는지
function readSeen() {
  if (document.documentElement.dataset.splashSeen === "1") return true;
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // 저장소를 못 써도 화면은 닫는다
  }
  document.documentElement.dataset.splashSeen = "1";
}

// pending: 로그인 여부를 아직 모를 때(불러오는 중) 보여 주는 로고만 있는 모양. 아무 동작도 하지 않는다
export function WelcomeSplash({ loggedIn, pending = false }: { loggedIn: boolean; pending?: boolean }) {
  const router = useRouter();
  const seenBefore = useSyncExternalStore(noSubscribe, readSeen, () => false);
  const [closed, setClosed] = useState(false);
  // 메이 소개를 봤는지. 서버에서는 알 수 없어(null) 그동안 버튼을 숨긴다 (버튼이 보였다가 소개로 바뀌지 않게)
  const introSeenBefore = useSyncExternalStore<boolean | null>(noSubscribe, hasSeenMayIntro, () => null);
  const [introDone, setIntroDone] = useState(false);
  const introSeen = introDone || introSeenBefore;
  const open = !seenBefore && !closed;

  const close = useCallback(() => {
    markSeen();
    setClosed(true);
  }, []);

  // 이 화면을 떠나는 길은 아래 버튼·링크(또는 자동 이동)뿐이라, 각각 "봤음"을 남긴다

  // 로그인한 사람: 1.5초 뒤 냉장고로
  useEffect(() => {
    if (pending || !open || !loggedIn) return;
    const t = setTimeout(close, AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [open, loggedIn, close, pending]);

  // 남긴 재료가 있어도 늘 재료 고르기로 간다 (slices.md S5, 2026-12-19 사용자)
  function start() {
    markSeen();
    router.push("/items/new");
  }

  if (!open) return null;

  if (!loggedIn && !pending && introSeen === false) {
    return (
      <div data-splash className="fixed inset-0 z-40 flex justify-center bg-background-gray-0 md:bg-background-gray-100">
        <div className="flex w-full max-w-md flex-col bg-background-gray-0 md:shadow-level-2">
          <MayIntro onDone={() => setIntroDone(true)} />
        </div>
      </div>
    );
  }

  return (
    <div
      data-splash
      data-testid="welcome-splash"
      className="fixed inset-0 z-40 flex justify-center bg-background-gray-0 md:bg-background-gray-100"
      onClick={loggedIn && !pending ? close : undefined}
    >
      <div
        data-splash-wait={pending || (!loggedIn && introSeen === null) ? "" : undefined}
        className="flex w-full max-w-md flex-col bg-background-gray-0 md:shadow-level-2"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pt-2 pb-8">
          <h1>
            <Logo />
          </h1>
          <p className="text-center text-body-1 text-font-gray-700">
            가족과 냉장고를 함께 쓰며
            <br />
            남은 재료를 같이 챙겨요
          </p>
        </div>
        {!loggedIn && !pending && (
          <div
            className={`flex flex-col items-center gap-3 px-4 pt-3 pb-[calc(40px+env(safe-area-inset-bottom))] ${
              introSeen === null ? "invisible" : ""
            }`}
          >
            <button type="button" onClick={start} className={button("primary", "md", "w-full")}>
              로그인 없이 시작
            </button>
            <p className="text-body-2 text-font-gray-700">
              이미 쓰고 있나요?{" "}
              <Link href="/login" onClick={markSeen} className={textLink}>
                로그인
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
