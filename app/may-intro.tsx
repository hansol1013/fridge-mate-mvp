"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./components";
import { badge, button, ingredientCard } from "./ui";

// S5-1 메이 소개 "불이 켜지면" (Figma 198:2612 · 2622 · 2643 · 2685 · 2715, 2026-12-22 사용자)
// - 로그인 안 한 사람이 앱을 처음 열면 환영 화면보다 먼저 한 번만. 끝까지 보거나 건너뛰면 환영 화면으로 가고 다시 나오지 않는다
//   (우리 집 > 메이 소개 다시 보기로는 언제든 볼 수 있다: household/replay-may-intro.tsx)
// - 불 꺼진 화면 → 1초 뒤(또는 누르면) 등불 빛이 커지면서 메이가 서서히 나타난다. 움직임 줄이기면 켜진 화면부터
// - 버튼 또는 좌우로 밀기로 넘긴다. 메이는 늘 같은 자리·크기(140)이고 표정과 재료만 바뀐다
// - 장면이 뜨면 카드 → 제목 → 설명이 위에서부터 하나씩 떠오른다. 움직임 줄이기면 바로 보인다
// - 카드·띠는 설명용 그림이라 눌리지 않는다

const SEEN_KEY = "fridge-mate:may-intro-seen";
const LIGHT_ON_MS = 1000;
const GLOW_MS = 2000; // 빛이 커지고 어둠이 다 걷히는 시간. 아래 delay + duration 의 끝과 같게
const SWIPE_PX = 48;
const RISE_STEP_MS = 150; // 하나씩 떠오르는 간격
const RISE_AFTER_LIGHT_MS = 1500; // 첫 장면은 밝은 빛이 걷힐 즈음부터 떠오른다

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
    textFrom: 0, // 제목이 몇 번째로 떠오르는지 (앞의 카드 다음)
  },
  {
    face: "fresh",
    title: "넣어 둔 재료를 기억해요",
    body: ["냉장고에 뭐가 있는지", "언제든 볼 수 있어요."],
    next: "다음",
    textFrom: 4,
  },
  {
    face: "soon",
    title: "잊기 전에 알려드려요",
    body: ["기한이 7일 안으로 다가오면", "홈에 모아 둘게요."],
    next: "다음",
    textFrom: 3,
  },
  {
    face: "recommend",
    title: "있는 재료로 요리를 찾아요",
    body: ["첫 재료를 넣으면", "바로 시작할 수 있어요."],
    next: "시작하기",
    textFrom: 3,
  },
] as const;

// 2번 장면에서 왼쪽으로 흘러가는 재료 (설명용 예시)
const FLOWING_ITEMS = [
  { icon: "egg", name: "달걀", storage: "냉장", dday: "D-9" },
  { icon: "green-onion", name: "대파", storage: "신선", dday: "D-12" },
  { icon: "tofu", name: "두부", storage: "냉장", dday: "D-8" },
  { icon: "carrot", name: "당근", storage: "신선", dday: "D-14" },
  { icon: "dumpling", name: "만두", storage: "냉동", dday: "D-40" },
  { icon: "onion", name: "양파", storage: "신선", dday: "D-20" },
];

// replay: 우리 집에서 다시 볼 때. 건너뛰기와 마지막 버튼이 "닫기"가 된다
export function MayIntro({ onDone, replay = false }: { onDone: () => void; replay?: boolean }) {
  const [index, setIndex] = useState(0);
  // 브라우저에서만 그려지므로(welcome-splash.tsx) window 를 바로 볼 수 있다
  const [lit, setLit] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // 어둠이 다 걷힐 때까지 true. 그동안은 버튼·밀기를 받지 않는다 (불을 켜려고 누른 것이 "반가워요"로 이어지지 않게)
  const [dark, setDark] = useState(!lit);
  // 떠오르기 시작할 때까지 기다리는 시간. 불을 켜는 첫 장면만 길고, 한 번이라도 넘기면 0
  const [riseWait, setRiseWait] = useState(lit ? 0 : RISE_AFTER_LIGHT_MS);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const scene = SCENES[index];
  const last = index === SCENES.length - 1;

  useEffect(() => root.current?.focus(), []);

  useEffect(() => {
    if (lit) return;
    const t = setTimeout(() => setLit(true), LIGHT_ON_MS);
    return () => clearTimeout(t);
  }, [lit]);

  useEffect(() => {
    if (!lit || !dark) return;
    const t = setTimeout(() => setDark(false), GLOW_MS);
    return () => clearTimeout(t);
  }, [lit, dark]);

  function finish() {
    markMayIntroSeen();
    onDone();
  }

  function move(step: 1 | -1) {
    const to = index + step;
    // 마지막 장면에서는 밀어도 나가지 않는다 (버튼으로만)
    if (to < 0 || to >= SCENES.length) return;
    setIndex(to);
    setRiseWait(0);
  }

  // order 번째로 떠오른다. 불이 꺼져 있는 동안은 멈춰 있다
  function rise(order: number): React.CSSProperties {
    return {
      animationDelay: `${riseWait + order * RISE_STEP_MS}ms`,
      animationPlayState: lit ? "running" : "paused",
    };
  }

  function onTouchEnd(e: React.TouchEvent) {
    const from = touch.current;
    touch.current = null;
    if (!from || dark) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    move(dx < 0 ? 1 : -1);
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
      className="relative isolate flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden bg-background-gray-0 outline-none"
    >
      {/* 불 꺼진 화면. 빛이 퍼진 뒤에 걷힌다 */}
      {dark && (
        <span
          aria-hidden
          className={`pointer-events-none absolute inset-0 z-10 bg-gray-900 transition-opacity delay-1000 duration-500 ${
            lit ? "opacity-0" : ""
          }`}
        />
      )}

      <div className="flex h-[calc(var(--spacing-header)+env(safe-area-inset-top))] shrink-0 items-center justify-end px-4 pt-[env(safe-area-inset-top)]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finish();
          }}
          className={`relative z-20 min-h-11 px-2 text-label-m transition-colors delay-500 duration-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 ${
            lit ? "text-primary-800 hover:text-primary-900" : "text-font-w-gray-0"
          }`}
        >
          {replay ? "닫기" : "건너뛰기"}
        </button>
      </div>

      <div inert={dark} className="flex min-h-0 flex-1 flex-col">
        <div
          className={`flex min-h-0 flex-1 flex-col items-center px-4 pt-20 [@media(min-height:601px)_and_(max-height:740px)]:pt-8 [@media(max-height:600px)]:pt-2 ${
            dark ? "" : "overflow-x-hidden overflow-y-auto [scrollbar-width:none]"
          }`}
        >
          <May index={index} dark={dark} lit={lit} />
          <div
            key={index}
            aria-live="polite"
            className={`flex w-full shrink-0 flex-col items-center gap-8 [@media(max-height:740px)]:gap-5 [@media(max-height:740px)]:pt-4 ${
              scene.face === "default" ? "pt-8" : "pt-6"
            }`}
          >
            {scene.face === "fresh" && <FlowingItems rise={rise} />}
            {scene.face === "soon" && (
              <div className="flex w-full flex-col gap-2">
                {[2, 3].map((count, i) => (
                  <div
                    key={count}
                    style={rise(i + 1)}
                    className="flex min-h-[73px] animate-rise items-center gap-3 rounded-12 bg-background-gray-50 px-4 py-3"
                  >
                    <Icon name="notifications" className="text-icon-gray-600" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-label-l font-semibold text-font-gray-900">곧 기한이 끝나요 {count}개</span>
                      <span className="text-body-2 text-font-gray-700">유통기한 7일 안 남았어요</span>
                    </span>
                    <Icon name="chevron_right" size={20} className="text-icon-gray-600" />
                  </div>
                ))}
              </div>
            )}
            {scene.face === "recommend" && (
              <div className="flex w-full flex-col gap-2">
                {["계란찜", "두부조림"].map((name, i) => (
                  <div
                    key={name}
                    style={rise(i + 1)}
                    className="flex animate-rise items-center gap-3 rounded-16 border border-border-gray-200 bg-background-gray-0 px-4 py-3"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-label-l font-semibold text-font-gray-900">{name}</span>
                      <span className="text-body-2 text-font-gray-700">재료 2/2</span>
                    </span>
                    <Icon name="chevron_right" size={20} className="text-icon-gray-600" />
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-col gap-3 text-center [@media(max-height:740px)]:gap-2">
              <h1 style={rise(scene.textFrom)} className="animate-rise text-tutie-1 font-semibold text-font-gray-900">{scene.title}</h1>
              <p style={rise(scene.textFrom + 1)} className="animate-rise text-body-1 text-font-gray-700">
                {scene.body[0]}
                <br />
                {scene.body[1]}
              </p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-center gap-6 px-4 pt-3 pb-[calc(40px+env(safe-area-inset-bottom))] [@media(max-height:700px)]:gap-4 [@media(max-height:700px)]:pb-[calc(20px+env(safe-area-inset-bottom))]">
          <div role="img" aria-label={`${SCENES.length}장 중 ${index + 1}번째`} className="flex gap-2">
            {SCENES.map((s, i) => (
              <span
                key={s.face}
                className={`h-2 w-2 rounded-full transition-colors duration-300 ${i === index ? "bg-primary-800" : "bg-border-gray-200"}`}
              />
            ))}
          </div>
          <button type="button" onClick={last ? finish : () => move(1)} className={button("primary", "md", "w-full")}>
            {last && replay ? "닫기" : scene.next}
          </button>
        </div>
      </div>
    </div>
  );
}

// 메이: 장면이 바뀌어도 같은 자리·크기. 새 표정이 위로 떠오른 뒤에 앞 표정을 지워 몸이 깜빡이지 않게 한다
function May({ index, lit, dark }: { index: number; lit: boolean; dark: boolean }) {
  return (
    <div
      aria-hidden
      data-testid="may"
      className={`relative aspect-square h-[140px] shrink-0 [@media(max-height:600px)]:h-[100px] ${dark ? "z-[11]" : ""}`}
    >
      {/* 등불(그림의 71.8%, 16.2%)에서 커지는 빛. 어둠보다 위, 메이보다 뒤 */}
      {dark && (
        <span
          className={`pointer-events-none absolute top-[16.2%] left-[71.8%] transition-opacity delay-[1200ms] duration-[800ms] ${
            lit ? "opacity-0" : ""
          }`}
        >
          <span
            className={`absolute -inset-[190px] rounded-full bg-[radial-gradient(closest-side,rgba(255,224,115,0.55),rgba(255,224,115,0.22)_35%,rgba(255,224,115,0))] transition-transform duration-[2000ms] ease-in-out ${
              lit ? "scale-[3]" : ""
            }`}
          />
          {/* 밝은 빛: 등불에서 퍼져 화면을 덮는다 (어둠이 탁한 회색으로 걷히지 않게) */}
          <span
            className={`absolute -inset-[190px] rounded-full bg-[radial-gradient(closest-side,#fffdf3,#fff6d2_50%,rgba(255,232,150,0.6)_72%,rgba(255,224,115,0))] transition-transform duration-[1600ms] ease-in-out ${
              lit ? "scale-[7]" : "scale-0"
            }`}
          />
        </span>
      )}
      {/* 메이는 빛이 커지는 동안 서서히 나타난다 */}
      <div className={`transition-opacity delay-300 duration-[1400ms] ease-in-out ${lit ? "" : "opacity-0"}`}>
        <span className="absolute -inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(255,230,140,0.55),rgba(255,242,190,0))]" />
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
            className={`absolute inset-0 h-full w-full transition-opacity ${
              i === index ? "z-[1] duration-300" : "opacity-0 delay-300 duration-0"
            }`}
          />
        ))}
      </div>
      {/* 꼬리표는 모자 왼쪽 빈 자리에 둔다 (메이를 밀거나 모자를 가리지 않게) */}
      <span
        className={`absolute top-0 right-[54%] z-[2] rounded-full bg-gray-900 px-4 py-2 text-label-m font-semibold whitespace-nowrap text-font-w-gray-0 ${
          SCENES[index].face === "soon" ? "animate-rise" : "opacity-0 transition-opacity duration-300"
        }`}
      >
        우유 · 내일까지
      </span>
      {/* 불 꺼진 화면의 등불. 메이의 등불이 나타나면 사라진다 */}
      {dark && (
        <span
          className={`pointer-events-none absolute top-[16.2%] left-[71.8%] z-[3] transition-opacity delay-[900ms] duration-700 ${
            lit ? "opacity-0" : ""
          }`}
        >
          <span className="absolute -inset-[10px] rounded-full bg-[radial-gradient(closest-side,#fff7b8,#ffe06b)]" />
        </span>
      )}
    </div>
  );
}

// 재료 카드가 왼쪽으로 끊김 없이 흘러간다 (같은 묶음 두 개를 이어 반만큼 옮긴다). 움직임 줄이기면 멈춰 있다
// 처음 보이는 네 장은 왼쪽부터 하나씩 떠오른다 (아래 pb-4 는 떠오르는 동안 카드 밑이 잘리지 않게)
function FlowingItems({ rise }: { rise: (order: number) => React.CSSProperties }) {
  return (
    <div aria-hidden data-testid="flowing-items" className="-mx-4 -mb-4 w-[calc(100%+2rem)] overflow-hidden pb-4">
      <div className="flex w-max motion-safe:animate-flow-left">
        {[...FLOWING_ITEMS, ...FLOWING_ITEMS].map((item, i) => (
          <div key={i} style={i < 4 ? rise(i) : undefined} className={`shrink-0 pr-2 ${i < 4 ? "animate-rise" : ""}`}>
            <div className={`${ingredientCard} w-36`}>
              <Image
                src={`/ingredients/${item.icon}.png`}
                alt=""
                width={40}
                height={40}
                loading="eager"
                draggable={false}
                className="h-10 w-10 object-contain"
              />
              <span className="text-label-l font-semibold text-font-gray-900">{item.name}</span>
              <span className="flex items-center gap-2">
                <span className={badge}>{item.storage}</span>
                <span className="text-body-2 text-font-gray-700">{item.dday}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
