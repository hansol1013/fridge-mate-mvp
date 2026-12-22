"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./components";
import { badge, button, ingredientCard } from "./ui";

// S5-1 메이 소개 "불이 켜지면" (Figma 198:2612 · 2622 · 2643 · 2685 · 2715, 2026-12-22 사용자)
// - [로그인 없이 시작]을 처음 누른 사람에게 한 번만. 끝까지 보거나 건너뛰면 다시 나오지 않는다
// - 불 꺼진 화면 → 1초 뒤(또는 누르면) 불이 켜지며 메이가 나타난다. 움직임 줄이기면 켜진 화면부터
// - 버튼 또는 좌우로 밀기로 넘긴다. 카드·띠는 설명용 그림이라 눌리지 않는다

const SEEN_KEY = "fridge-mate:may-intro-seen";
const LIGHT_ON_MS = 1000;
const FADE_MS = 700; // 아래 duration-700 과 같게
const SWIPE_PX = 48;

export function hasSeenMayIntro() {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    // 저장소를 못 쓰면 매번 나오지 않게 본 것으로 친다
    return true;
  }
}

function markMayIntroSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // 저장소를 못 써도 화면은 넘어간다
  }
}

const SCENES = [
  {
    face: "default",
    title: "안녕하세요, 메이예요",
    body: ["냉장고 문이 열리면", "불을 켜는 작은 요정이에요."],
    next: "반가워요",
  },
  {
    face: "fresh",
    title: "넣어 둔 재료를 기억해요",
    body: ["냉장고에 뭐가 있는지", "언제든 볼 수 있어요."],
    next: "다음",
  },
  {
    face: "soon",
    title: "잊기 전에 알려드려요",
    body: ["기한이 7일 안으로 다가오면", "홈에 모아 둘게요."],
    next: "다음",
  },
  {
    face: "recommend",
    title: "있는 재료로 요리를 찾아요",
    body: ["첫 재료를 넣으면", "바로 시작할 수 있어요."],
    next: "첫 재료 넣기",
  },
] as const;

export function MayIntro({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  // 버튼을 누른 뒤에만 그려지므로 window 를 바로 볼 수 있다
  const [lit, setLit] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // 어둠이 다 걷힐 때까지 true. 그동안은 버튼·밀기를 받지 않는다 (불을 켜려고 누른 것이 "반가워요"로 이어지지 않게)
  const [dark, setDark] = useState(!lit);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const scene = SCENES[index];

  useEffect(() => root.current?.focus(), []);

  useEffect(() => {
    if (lit) return;
    const t = setTimeout(() => setLit(true), LIGHT_ON_MS);
    return () => clearTimeout(t);
  }, [lit]);

  useEffect(() => {
    if (!lit || !dark) return;
    const t = setTimeout(() => setDark(false), FADE_MS);
    return () => clearTimeout(t);
  }, [lit, dark]);

  function finish() {
    markMayIntroSeen();
    onDone();
  }

  function next() {
    if (index === SCENES.length - 1) finish();
    else setIndex(index + 1);
  }

  function onTouchEnd(e: React.TouchEvent) {
    const from = touch.current;
    touch.current = null;
    if (!from || dark) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    // 마지막 장면에서는 밀어도 나가지 않는다 (버튼으로만)
    setIndex((i) => Math.min(Math.max(i + (dx < 0 ? 1 : -1), 0), SCENES.length - 1));
  }

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="group"
      aria-label="메이 소개"
      data-testid="may-intro"
      onClick={lit ? undefined : () => setLit(true)}
      onTouchStart={(e) => {
        // 두 손가락 터치는 밀기로 보지 않는다
        touch.current =
          e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      }}
      onTouchEnd={onTouchEnd}
      className="relative flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden outline-none"
    >
      <div className="flex h-header shrink-0 items-center justify-end px-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finish();
          }}
          className={`relative z-20 min-h-11 px-2 text-label-m transition-colors duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 ${
            lit ? "text-primary-800 hover:text-primary-900" : "text-font-w-gray-0"
          }`}
        >
          건너뛰기
        </button>
      </div>

      <div inert={dark} className="flex min-h-0 flex-1 flex-col">
        {/* 어두울 때는 스크롤 칸으로 두지 않는다 (어둠이 화면 전체를 덮어야 해서 잘리면 안 된다) */}
        <div
          className={`flex min-h-0 flex-1 flex-col items-center gap-6 px-4 [@media(max-height:700px)]:gap-3 ${
            dark ? "" : "overflow-y-auto [scrollbar-width:none]"
          }`}
        >
          <div className="flex min-h-[min(440px,54dvh)] w-full shrink-0 flex-col items-center justify-center gap-4">
            {scene.face === "soon" && (
              <span className="rounded-full bg-gray-900 px-4 py-2 text-label-m font-semibold text-font-w-gray-0">
                우유 · 내일까지
              </span>
            )}
            <May index={index} lit={lit} dark={dark} />
            {scene.face === "fresh" && (
              <div className="grid w-full grid-cols-2 gap-2">
                <SampleItem src="/ingredients/egg.png" name="달걀" storage="냉장" dday="D-9" />
                <SampleItem src="/ingredients/green-onion.png" name="대파" storage="신선" dday="D-12" />
              </div>
            )}
            {scene.face === "soon" && (
              <div className="flex min-h-14 w-full items-center gap-2 rounded-12 bg-background-gray-50 px-4 py-3">
                <Icon name="notifications" size={20} className="text-icon-gray-600" />
                <span className="text-label-l font-semibold text-font-gray-900">결정할 재료 2개</span>
                <span className="ml-auto text-body-2 text-font-gray-700">유통기한 7일 안 남았어요</span>
              </div>
            )}
            {scene.face === "recommend" && (
              <div className="flex w-full flex-col gap-1 rounded-16 border border-border-gray-200 bg-background-gray-0 px-4 py-3">
                <span className="text-label-l font-semibold text-font-gray-900">계란찜</span>
                <span className="text-body-2 text-font-gray-700">재료 2/2</span>
              </div>
            )}
          </div>
          <div aria-live="polite" className="flex shrink-0 flex-col gap-2 text-center">
            <h1 className="text-tutie-1 font-semibold text-font-gray-900">{scene.title}</h1>
            <p className="text-body-1 text-font-gray-700">
              {scene.body[0]}
              <br />
              {scene.body[1]}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-center gap-6 px-4 pt-3 pb-[calc(40px+env(safe-area-inset-bottom))] [@media(max-height:700px)]:gap-4 [@media(max-height:700px)]:pb-[calc(20px+env(safe-area-inset-bottom))]">
          <div role="img" aria-label={`${SCENES.length}장 중 ${index + 1}번째`} className="flex gap-2">
            {SCENES.map((s, i) => (
              <span
                key={s.face}
                className={`h-2 w-2 rounded-full transition-colors ${i === index ? "bg-primary-800" : "bg-border-gray-200"}`}
              />
            ))}
          </div>
          <button type="button" onClick={next} className={button("primary", "md", "w-full")}>
            {scene.next}
          </button>
        </div>
      </div>
    </div>
  );
}

// 메이 그림 4장을 겹쳐 두고 지금 것만 보인다 (넘길 때 그림이 늦게 뜨지 않게 미리 받는다)
function May({ index, lit, dark }: { index: number; lit: boolean; dark: boolean }) {
  return (
    <div
      aria-hidden
      className={`relative aspect-square shrink-0 ${index === 0 ? "h-[min(300px,38dvh)]" : "h-[min(240px,28dvh)]"}`}
    >
      <span className="absolute -inset-[18%] rounded-full bg-[radial-gradient(closest-side,rgba(255,230,140,0.55),rgba(255,242,190,0))]" />
      {SCENES.map((s, i) => (
        <Image
          key={s.face}
          src={`/may/${s.face}.webp`}
          alt=""
          width={300}
          height={300}
          unoptimized
          loading="eager"
          draggable={false}
          className={`absolute inset-0 h-full w-full ${i === index ? "" : "invisible"}`}
        />
      ))}
      {/* 불 꺼진 화면: 메이의 등불 자리(그림의 71.8%, 16.2%)를 가운데로 어둠과 빛을 둔다.
          다 걷히면 없앤다 (크기가 커서 스크롤 길이를 늘린다) */}
      {dark && (
        <span
          className={`pointer-events-none absolute top-[16.2%] left-[71.8%] z-10 transition-opacity duration-700 ${
            lit ? "opacity-0" : ""
          }`}
        >
          <span className="absolute -inset-[200vmax] bg-gray-900" />
          <span
            className={`absolute -inset-[190px] rounded-full bg-[radial-gradient(closest-side,rgba(255,224,115,0.55),rgba(255,224,115,0.22)_35%,rgba(255,224,115,0))] transition-transform duration-700 ${
              lit ? "scale-[3]" : ""
            }`}
          />
          <span className="absolute -inset-[15px] rounded-full bg-[radial-gradient(closest-side,#fff7b8,#ffe06b)]" />
        </span>
      )}
    </div>
  );
}

function SampleItem({ src, name, storage, dday }: { src: string; name: string; storage: string; dday: string }) {
  return (
    <div className={ingredientCard}>
      <Image src={src} alt="" width={40} height={40} loading="eager" className="h-10 w-10 object-contain" />
      <span className="text-label-l font-semibold text-font-gray-900">{name}</span>
      <span className="flex items-center gap-2">
        <span className={badge}>{storage}</span>
        <span className="text-body-2 text-font-gray-700">{dday}</span>
      </span>
    </div>
  );
}
