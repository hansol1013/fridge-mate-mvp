"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { itemIcon } from "@/lib/item-emoji";
import { Icon, Mascot } from "../components";
import { badge, button, chip, ingredientCard } from "../ui";

// 랜딩(/intro)의 아이폰 목업. 지금 앱 화면을 작게 다시 그려 "누르기 → 화면 바뀜 → 결과"를 되풀이한다.
//  - 한 동작 0.3초 안팎(화면 전환 300ms), 한 바퀴 5초. 화면에 보일 때만 재생
//  - 움직임 줄이기 설정이면 결과 화면 한 장으로 멈춘다
//  - 그림이므로 화면 읽기 프로그램이 읽지 않는다(aria-hidden + inert)
//  - 아이폰 아래 1/3은 잘라 2/3만 보인다. 아래 고정 버튼·토스트는 보이는 부분 아래쪽에 붙인다

const LOOP_MS = 5000;
const SCREEN_W = 375; // 실제 휴대폰 폭으로 그린 뒤 줄인다
const SCREEN_H = 560; // 보이는 2/3 높이 (실제 화면 약 812의 2/3)

const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const m = window.matchMedia(reducedQuery);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
const getReduced = () => window.matchMedia(reducedQuery).matches;
const getServerReduced = () => false;

/** steps: 각 단계가 시작되는 시각(ms). 마지막 단계가 결과 화면이다 */
function usePlayer(steps: number[]) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, getServerReduced);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let timers: number[] = [];
    let loopTimer = 0;
    const stop = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
      window.clearInterval(loopTimer);
    };
    const runOnce = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = steps.map((at, i) => window.setTimeout(() => setStep(i), at));
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        stop();
        if (entry.isIntersecting) {
          runOnce();
          loopTimer = window.setInterval(runOnce, LOOP_MS);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, [reduced, steps]);

  return { ref, step: reduced ? steps.length - 1 : step };
}

/** 아이폰 테두리. 위쪽 2/3만 보인다.
 *  fade: 아래가 어떤 배경 위에서도 투명하게 사라진다(mask) — 카드 아래 끝에 걸쳐 잘라 쓸 때는 끈다 */
function PhoneFrame({ fade, children }: { fade: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`relative mx-auto w-fit rounded-t-[48px] bg-gray-900 px-2 pt-2 shadow-level-2 ${
        fade ? "mask-b-from-84% mask-b-to-100%" : ""
      }`}
    >
      {/* 다이내믹 아일랜드 */}
      <div className="absolute top-4 left-1/2 z-20 h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-gray-900" />
      <div className="relative overflow-hidden rounded-t-[40px] bg-background-gray-0">{children}</div>
    </div>
  );
}

/** 375폭으로 그린 화면을 zoom으로 줄인다 (transform과 달리 글자가 흐려지지 않는다) */
function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative flex flex-col overflow-hidden bg-background-gray-0"
      style={{ width: SCREEN_W, height: SCREEN_H, zoom: "var(--mock-zoom)" }}
    >
      {/* 상태 표시줄 자리 (다이내믹 아일랜드와 겹치지 않게) */}
      <div className="flex h-14 shrink-0 items-center px-8 text-label-l font-semibold text-font-gray-900">9:41</div>
      <div className="relative flex-1">{children}</div>
    </div>
  );
}

// 휴대폰·태블릿 폭에서는 화면 폭 288, 넓은 PC(1024~)에서는 lg 360 · md 330
const ZOOM = {
  lg: "[--mock-zoom:0.768] lg:[--mock-zoom:0.96]",
  md: "[--mock-zoom:0.768] lg:[--mock-zoom:0.88]",
};

function Mockup({
  steps,
  size = "md",
  fade = false,
  children,
}: {
  steps: number[];
  size?: keyof typeof ZOOM;
  fade?: boolean;
  children: (step: number) => React.ReactNode;
}) {
  const { ref, step } = usePlayer(steps);
  return (
    <div ref={ref} aria-hidden="true" inert className={`text-left select-none ${ZOOM[size]}`}>
      <PhoneFrame fade={fade}>
        <Screen>{children(step)}</Screen>
      </PhoneFrame>
    </div>
  );
}

/* ---------- 작은 앱 부품 (지금 앱과 같은 토큰·클래스) ---------- */

/** 화면 전환 (300ms): 실제 앱처럼 새 화면이 오른쪽에서 밀려 들어와 이전 화면을 덮는다.
 *  이전 화면은 다 덮인 뒤(300ms 뒤)에 치운다 — 두 화면이 겹쳐 비치지 않게 */
function Scene({ show, children }: { show: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`absolute inset-0 flex flex-col bg-background-gray-0 transition-transform duration-300 ease-out ${
        show ? "z-10 translate-x-0" : "z-0 translate-x-full delay-300"
      }`}
    >
      {children}
    </div>
  );
}

function Header({ title, back, right }: { title: string; back?: boolean; right?: React.ReactNode }) {
  return (
    <div className="flex h-header shrink-0 items-center gap-1 px-4">
      {back && <Icon name="arrow_back_ios_new" className="-ml-1 text-icon-gray-900" />}
      <span className={`min-w-0 flex-1 truncate font-semibold text-font-gray-900 ${back ? "text-tutie-3" : "text-tutie-1"}`}>{title}</span>
      {right}
    </div>
  );
}

/** 누르는 손가락 자리. 누르는 것 한가운데에 0.3초 동안 커졌다 사라진다 (부모는 relative) */
function Tap({ on }: { on: boolean }) {
  return (
    <span
      className={`pointer-events-none absolute top-1/2 left-1/2 z-30 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gray-900/25 ring-2 ring-background-gray-0 transition-all duration-300 ${
        on ? "scale-100 opacity-100" : "scale-50 opacity-0"
      }`}
    />
  );
}

function MockToast({ show, text }: { show: boolean; text: string }) {
  return (
    <div
      className={`absolute inset-x-4 bottom-5 z-20 flex items-center justify-between gap-3 rounded-8 bg-gray-900 px-4 py-3 text-body-2 text-font-w-gray-0 shadow-level-2 transition-all duration-300 ${
        show ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
      }`}
    >
      <span>{text}</span>
      <span className="shrink-0 text-label-m font-semibold text-primary-200 underline underline-offset-2">되돌리기</span>
    </div>
  );
}

function Pic({ name, storage }: { name: string; storage: string }) {
  const icon = itemIcon(name, storage);
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-8 bg-background-gray-50 text-2xl">
      {icon.src ? <Image src={icon.src} alt="" width={40} height={40} unoptimized className="h-8 w-8 object-contain" /> : icon.emoji}
    </span>
  );
}

function Card({
  name,
  storage,
  dday,
  tag,
  pop,
  tap,
}: {
  name: string;
  storage: string;
  dday: string;
  tag?: string;
  pop?: boolean;
  tap?: boolean;
}) {
  return (
    <div
      className={`${ingredientCard} relative transition-all duration-300 ${pop === false ? "scale-95 opacity-0" : "scale-100 opacity-100"}`}
    >
      <Pic name={name} storage={storage} />
      <span className="text-label-l font-semibold text-font-gray-900">{name}</span>
      <span className="flex items-center gap-1.5">
        <span className={badge}>{storage}</span>
        <span className="text-body-2 font-semibold text-font-gray-900">{dday}</span>
        {tag && <span className={`${badge} bg-primary-50 text-primary-800`}>{tag}</span>}
      </span>
      {tap !== undefined && <Tap on={tap} />}
    </div>
  );
}

function DecideBand({ pressed }: { pressed?: boolean }) {
  return (
    <div
      className={`relative mx-4 flex min-h-14 items-center gap-2 rounded-12 px-4 py-3 transition-colors duration-300 ${
        pressed ? "bg-background-gray-100" : "bg-background-gray-50"
      }`}
    >
      <Icon name="notifications" size={20} className="text-icon-gray-600" />
      <span className="text-label-l font-semibold text-font-gray-900">결정할 재료 1개</span>
      <span className="ml-auto text-body-2 text-font-gray-700">7일 안 남았어요</span>
      <Icon name="chevron_right" size={20} className="text-icon-gray-600" />
      <Tap on={!!pressed} />
    </div>
  );
}

/* ---------- 기능 1: 재료 남기기 (S1-1 → S1-2 → 냉장고 + 토스트) ---------- */

const GRID = ["양파", "대파", "다진마늘", "감자", "당근", "애호박", "두부", "계란", "김치", "우유", "치즈", "만두"];
// 0 고르기 · 1 두부 누름 · 2 우유 누름 · 3 다음 누름 · 4 구분·기한 · 5 +7일 누름 · 6 남기기 누름 · 7 냉장고+토스트
const STEPS_ADD = [0, 500, 900, 1300, 1600, 2100, 2600, 2900];

export function AddMockup() {
  return (
    <Mockup steps={STEPS_ADD}>
      {(s) => {
        const tofu = s >= 1;
        const milk = s >= 2;
        return (
          <>
            <Scene show={s <= 3}>
              <Header title="무엇을 남길까요?" />
              <div className="grid grid-cols-4 gap-2 px-4 pt-2">
                {GRID.map((g) => {
                  const on = (g === "두부" && tofu) || (g === "우유" && milk);
                  return (
                    <span
                      key={g}
                      className={`relative flex h-[72px] items-center justify-center rounded-12 border text-label-m font-medium transition-colors duration-300 ${
                        on ? "border-primary-700 bg-primary-50" : "border-border-gray-100 bg-background-gray-0"
                      } text-font-gray-900`}
                    >
                      {on && <Icon name="check" size={20} className="absolute top-1 right-1 text-primary-700" />}
                      {g}
                      {g === "두부" && <Tap on={s === 1} />}
                      {g === "우유" && <Tap on={s === 2} />}
                    </span>
                  );
                })}
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-background-gray-0 px-4 pt-3 pb-5 shadow-level-1">
                <span className={button("primary", "md", `relative w-full ${s === 3 ? "bg-primary-900" : ""}`)}>
                  {milk ? "2개 고르고 다음" : tofu ? "1개 고르고 다음" : "다음"}
                  <Tap on={s === 3} />
                </span>
              </div>
            </Scene>

            <Scene show={s >= 4 && s <= 6}>
              <Header title="2개를 남겨요" back />
              <div className="flex flex-col gap-4 px-4 pt-2">
                <span className="text-tutie-3 font-semibold text-font-gray-900">한 번에 정하기</span>
                <div className="flex flex-col gap-2">
                  <span className="text-body-2 text-font-gray-700">구분</span>
                  <div className="flex gap-2">
                    {["냉장", "냉동", "신선", "소스", "기타"].map((k) => (
                      <span key={k} className={chip(k === "냉장")}>
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-body-2 text-font-gray-700">유통기한</span>
                  <div className="flex gap-2">
                    {["+3일", "+7일", "날짜 고르기", "기한 없음"].map((k) => (
                      <span key={k} className={`relative ${chip(k === "+7일" && s >= 5)}`}>
                        {k}
                        {k === "+7일" && <Tap on={s === 5} />}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col">
                  {["두부", "우유"].map((n) => (
                    <span key={n} className="flex min-h-14 items-center justify-between border-b border-border-gray-100">
                      <span className="flex items-center gap-2 text-body-1 font-semibold text-font-gray-900">
                        {n} <span className={badge}>냉장</span>
                      </span>
                      <span className="text-body-2 text-font-gray-700">{s >= 5 ? "12.27까지" : "기한 없음"}</span>
                    </span>
                  ))}
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-background-gray-0 px-4 pt-3 pb-5 shadow-level-1">
                <span className={button("primary", "md", `relative w-full ${s === 6 ? "bg-primary-900" : ""}`)}>
                  2개 남기기
                  <Tap on={s === 6} />
                </span>
              </div>
            </Scene>

            <Scene show={s >= 7}>
              <Header title="내 냉장고" />
              <div className="px-4 pt-2 pb-3 text-tutie-3 font-semibold text-font-gray-900">
                냉장고에 있어요 <span className="text-font-gray-500">2</span>
              </div>
              <div className="grid grid-cols-2 gap-3 px-4">
                <Card name="두부" storage="냉장" dday="D-7" pop={s >= 7} />
                <Card name="우유" storage="냉장" dday="D-7" pop={s >= 7} />
              </div>
              <MockToast show={s >= 7} text="2개 남겼어요" />
            </Scene>
          </>
        );
      }}
    </Mockup>
  );
}

/* ---------- 기능 2: 결정할 재료 정하기 (냉장고 띠 → 결정할 재료 → 쓰기 → 토스트) ---------- */

// 0 냉장고 · 1 띠 누름 · 2 결정할 재료 · 3 쓰기 누름 · 4 정함 + 토스트
const STEPS_DECIDE = [0, 900, 1200, 2200, 2500];

export function DecideMockup() {
  return (
    <Mockup steps={STEPS_DECIDE}>
      {(s) => (
        <>
          <Scene show={s <= 1}>
            <Header title="우리집 냉장고" />
            <DecideBand pressed={s === 1} />
            <div className="px-4 pt-6 pb-3 text-tutie-3 font-semibold text-font-gray-900">
              냉장고에 있어요 <span className="text-font-gray-500">4</span>
            </div>
            <div className="grid grid-cols-2 gap-3 px-4">
              <Card name="두부" storage="냉장" dday="D-2" />
              <Card name="우유" storage="냉장" dday="D-9" />
              <Card name="만두" storage="냉동" dday="D-40" />
              <Card name="대파" storage="신선" dday="D-12" />
            </div>
          </Scene>

          <Scene show={s >= 2}>
            <Header title="결정할 재료" back />
            <p className="px-4 pt-2 text-body-2 text-font-gray-700">유통기한이 7일 안 남은 재료예요. 쓸지 버릴지 정해요</p>
            <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="flex items-center gap-2">
                  <span className="text-body-1 font-semibold text-font-gray-900">두부</span>
                  <span className={badge}>냉장</span>
                </span>
                <span className="text-body-2 text-font-gray-700">D-2 · 한솔이 12월 18일에 남김</span>
              </span>
              {s >= 4 ? (
                <span className="inline-flex h-9 shrink-0 items-center rounded-8 bg-primary-50 px-3 text-label-m font-semibold text-primary-800">
                  쓰기로 정함
                </span>
              ) : (
                <span className="flex shrink-0 gap-2">
                  <span className={button("secondary", "sm")}>버리기</span>
                  <span className={button("tonal", "sm", `relative ${s === 3 ? "bg-primary-100" : ""}`)}>
                    쓰기
                    <Tap on={s === 3} />
                  </span>
                </span>
              )}
            </div>
            <MockToast show={s >= 4} text="두부 쓰기로 정했어요" />
          </Scene>
        </>
      )}
    </Mockup>
  );
}

/* ---------- 기능 3: 다 썼어요 → 살 것 (가족 냉장고 → 재료 시트 → 다 썼어요 → 토스트) ---------- */

// 0 냉장고 · 1 카드 누름 · 2 시트 올라옴 · 3 다 썼어요 누름 · 4 카드 빠짐 + 토스트
const STEPS_DONE = [0, 900, 1200, 2200, 2500];

export function DoneMockup() {
  return (
    <Mockup steps={STEPS_DONE}>
      {(s) => (
        <>
          <Header title="우리집 냉장고" />
          <div className="px-4 pt-2 pb-3 text-tutie-3 font-semibold text-font-gray-900">
            냉장고에 있어요 <span className="text-font-gray-500">{s >= 4 ? 3 : 4}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 px-4">
            <Card name="두부" storage="냉장" dday="D-2" tag="쓰기" pop={s < 4} tap={s === 1} />
            <Card name="우유" storage="냉장" dday="D-9" />
            <Card name="만두" storage="냉동" dday="D-40" />
            <Card name="대파" storage="신선" dday="D-12" />
          </div>

          {/* 재료 시트 */}
          <div
            className={`absolute inset-0 z-10 bg-gray-900/40 transition-opacity duration-300 ${s >= 2 && s <= 3 ? "opacity-100" : "opacity-0"}`}
          />
          <div
            className={`absolute inset-x-0 bottom-0 z-10 flex flex-col gap-4 rounded-t-24 bg-background-gray-0 px-4 pt-6 pb-5 transition-transform duration-300 ${
              s >= 2 && s <= 3 ? "translate-y-0" : "translate-y-full"
            }`}
          >
            <span className="flex items-center gap-3">
              <Pic name="두부" storage="냉장" />
              <span className="flex flex-col">
                <span className="text-tutie-3 font-semibold text-font-gray-900">두부</span>
                <span className="text-body-2 text-font-gray-700">냉장 · D-2 · 엄마가 남김</span>
              </span>
            </span>
            <span className={button("primary", "md", `relative w-full ${s === 3 ? "bg-primary-900" : ""}`)}>
              다 썼어요
              <Tap on={s === 3} />
            </span>
            <span className="text-center text-label-m text-font-gray-700">고치기</span>
          </div>
          <MockToast show={s >= 4} text="살 것에 담았어요" />
        </>
      )}
    </Mockup>
  );
}

/* ---------- 첫 화면: 큰 휴대폰 + 큰 캐릭터 (움직이지 않음). 노트북 목업은 사용자 요청으로 뺌 (2026-12-20) ---------- */

/** 아래까지 다 보이는 휴대폰 (우리집 냉장고: 재료 카드가 화면을 채운다) */
/** 폰 테두리는 폭의 2.5% 이하로 얇게 (taste-skill 목업 기준, 2026-12-20) */
function FullPhone() {
  return (
    <div className="relative rounded-[44px] bg-gray-900 p-1.5 shadow-level-2">
      <div className="absolute top-4 left-1/2 z-20 h-5 w-[72px] -translate-x-1/2 rounded-full bg-gray-900" />
      <div className="overflow-hidden rounded-[38px] bg-background-gray-0">
        <div className="relative flex flex-col" style={{ width: 375, height: 740, zoom: 0.6 }}>
          <div className="flex h-14 shrink-0 items-center px-8 text-label-l font-semibold text-font-gray-900">9:41</div>
          <Header title="우리집 냉장고" />
          <DecideBand />
          <div className="px-4 pt-5 pb-3 text-tutie-3 font-semibold text-font-gray-900">
            냉장고에 있어요 <span className="text-font-gray-500">6</span>
          </div>
          <div className="grid grid-cols-2 gap-3 px-4">
            <Card name="두부" storage="냉장" dday="D-2" tag="쓰기" />
            <Card name="우유" storage="냉장" dday="D-9" />
            <Card name="대파" storage="신선" dday="D-12" />
            <Card name="계란" storage="냉장" dday="D-14" />
            <Card name="만두" storage="냉동" dday="D-40" />
            <Card name="김치" storage="냉장" dday="D-60" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function HeroDevices() {
  return (
    // 설계 크기 480 × 580으로 그린 뒤 화면 폭에 맞춰 줄인다
    <div
      aria-hidden="true"
      inert
      className="mx-auto w-fit text-left select-none [zoom:0.68] sm:[zoom:0.85] md:[zoom:0.7] lg:[zoom:0.85] xl:[zoom:0.95]"
    >
      <div className="relative h-[580px] w-[480px]">
        <div className="absolute top-0 left-10 z-10 [zoom:1.25]">
          <FullPhone />
        </div>
        {/* 캐릭터 뒤 은은한 빛 (사용자 요청, 2026-12-20: 남색 바탕에서 파란 캐릭터 윤곽을 살린다) */}
        <div className="absolute -right-28 -bottom-10 z-0 h-[440px] w-[440px] rounded-full bg-radial from-primary-200/50 from-0% to-transparent to-70%" />
        {/* 큰 캐릭터가 휴대폰 오른쪽 아래에 겹쳐 선다 */}
        <div className="absolute right-0 bottom-0 z-30 [zoom:1.5]">
          <Mascot size={136} />
        </div>
      </div>
    </div>
  );
}
