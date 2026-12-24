"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { button } from "../ui";
import { ExpiringScreen, FridgeScreen, PhoneFrame, type Result, TofuCard } from "./app-screens";
import { StartLink } from "./start-link";

// L-1 첫 화면 (docs/12_landing-storyboard.md 4장 "첫 화면 스크롤 장면")
//  - 넓은 PC: 무대가 멈춰 있는 동안 스크롤한 만큼 컷 1(제목) → 2(휴대폰이 올라옴) → 3(다 썼어요) → 4(재료가 퍼짐)
//  - 휴대폰·낮은 창·움직임 줄이기: 제목과 결과를 한 장에 담은 멈춘 장면. 어느 쪽인지는 CSS(stage:)가 가른다
//  - PC: 둥근 무대가 스크롤한 만큼 화면 가로 끝까지 넓어진다 (--grow 0→1. 휴대폰은 처음부터 꽉 차 있다)
//  - 스크롤할 때는 무대의 CSS 변수만 바꾼다. 투명도·위치·크기와 자르는 모양만 움직인다

/** globals.css 의 @custom-variant stage 와 같은 조건 */
const STAGE_QUERY = "(min-width: 1024px) and (min-height: 800px) and (prefers-reduced-motion: no-preference)";
const REDUCED = "(prefers-reduced-motion: reduce)";
const STAGE_H = 720; // 좌표를 정한 무대 높이. 창이 더 높으면 무대가 커지고 그만큼 가운데로 내린다

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** from~to 구간에서 0→1 로 부드럽게 */
function ramp(y: number, from: number, to: number) {
  const t = clamp01((y - from) / (to - from));
  return t * t * (3 - 2 * t);
}

// 재료 타일 ⑦. s: 퍼진 자리(컷 4), l: PC 멈춘 장면, m: 휴대폰 (없으면 휴대폰에서는 뺀다)
// x 는 무대 1280 기준 타일 가운데(%), y 는 타일 위(px)
type Tile = { image: string; s: [number, number]; l: [number, number]; m?: string };
const pct = (left: number) => ((left + 48) / 1280) * 100;
const TILES: Tile[] = [
  { image: "milk", s: [pct(96), 120], l: [pct(96), 150], m: "top-[276px] left-[max(8px,calc(50%-280px))]" },
  { image: "green-onion", s: [pct(264), 232], l: [pct(250), 300], m: "top-[264px] right-[max(8px,calc(50%-280px))]" },
  { image: "egg", s: [pct(88), 368], l: [pct(96), 450], m: "top-[356px] left-[max(8px,calc(50%-240px))]" },
  { image: "dumpling", s: [pct(256), 504], l: [pct(270), 560] },
  { image: "onion", s: [pct(920), 104], l: [pct(1080), 90], m: "top-[366px] right-[max(8px,calc(50%-240px))]" },
  { image: "zucchini", s: [pct(1096), 216], l: [pct(905), 330] },
  { image: "napa-cabbage", s: [pct(928), 336], l: [pct(1090), 300] },
];

export function Hero() {
  const stage = useRef<HTMLDivElement>(null);
  const [tap, setTap] = useState(false);
  const [done, setDone] = useState(false);
  const [fridge, setFridge] = useState(false);

  useEffect(() => {
    const el = stage.current;
    // 이 화면은 창이 아니라 바깥 상자가 스크롤된다
    const box = el?.closest<HTMLElement>("[data-intro-scroll]");
    if (!el || !box) return;
    const wide = window.matchMedia(STAGE_QUERY);
    const reduced = window.matchMedia(REDUCED);
    let frame = 0;

    const draw = () => {
      frame = 0;
      const y = wide.matches ? box.scrollTop : 0;
      const mid = Math.max(0, (el.clientHeight - STAGE_H) / 2);
      const rise = ramp(y, 200, 800);
      const gone = ramp(y, 200, 500);
      const shrink = ramp(y, 1200, 1300);
      const set = (name: string, value: number | string) => el.style.setProperty(name, String(value));
      // 낮은 창에서는 첫 화면이 바로 지나가서 조금 더 빨리 넓힌다
      set("--grow", reduced.matches ? 0 : ramp(box.scrollTop, 0, wide.matches ? 500 : 300));
      set("--text-o", 1 - gone);
      set("--text-y", `${-40 * gone}px`);
      set("--text-v", gone === 1 ? "hidden" : "visible");
      set("--phone-y", `${rise * (58 + mid - 400)}px`);
      set("--card-y", `${rise * (340 + mid - 556)}px`);
      set("--card-o", 1 - shrink);
      set("--card-s", 1 - 0.3 * shrink);
      set("--spread", ramp(y, 1300, 1700));
      set("--may", ramp(y, 1600, 1800));
      set("--mid", `${mid}px`);
      setTap(y >= 900 && y < 1000);
      setDone(y >= 1000);
      setFridge(y >= 1300);
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    draw();
    box.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    wide.addEventListener("change", request);
    reduced.addEventListener("change", request);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      wide.removeEventListener("change", request);
      reduced.removeEventListener("change", request);
    };
  }, []);

  const result: Result = done ? "after" : "stage-before";

  return (
    <section
      aria-labelledby="intro-title"
      className="@container w-full stage:h-[calc(1980px+var(--stage-h))] stage:[--stage-h:clamp(720px,calc(100svh-80px),980px)]"
    >
      <div
        ref={stage}
        // 처음에는 양옆(--side)과 아래(--gap)를 둥글게 잘라 두고, --grow 만큼 자른 곳을 편다
        className="relative isolate h-[715px] overflow-hidden [--gap:0px] [--keep:calc(1-var(--grow,0))] [--side:max(32px,calc(50cqw-640px))] lg:h-[720px] lg:[clip-path:inset(0_calc(var(--side)*var(--keep))_calc(var(--gap)*var(--keep))_round_calc(24px*var(--keep)))] stage:sticky stage:top-20 stage:h-(--stage-h) stage:[--gap:24px]"
      >
        {/* 배경 빛 (사용자 요청: 빛 번짐 금지의 예외) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* 넓어질수록 하늘색이 차올라 흰 바탕과 나뉜다 */}
          <div className="absolute inset-0 hidden bg-primary-50 opacity-[calc(var(--grow,0)*0.7)] lg:block" />
          <div className="absolute -top-1/4 -left-1/4 h-[90%] w-[70%] rounded-full bg-radial from-primary-50 to-transparent to-70%" />
          <div className="absolute top-1/4 -right-1/4 h-full w-[75%] rounded-full bg-radial from-primary-100/80 to-transparent to-70%" />
          <div className="absolute -bottom-1/3 left-1/6 h-[80%] w-[60%] rounded-full bg-radial from-primary-100/70 to-transparent to-70%" />
        </div>

        {/* 내용은 넓어지지 않는다: 폭 1280 그대로 가운데 */}
        <div className="@container relative mx-auto h-full w-full lg:w-[min(1280px,calc(100%-64px))]">
          {/* 제목·버튼 ①②③④ */}
          <div className="relative z-20 flex flex-col items-center px-4 pt-7 text-center lg:pt-16 stage:translate-y-(--text-y) stage:opacity-(--text-o) stage:[visibility:var(--text-v)]">
            <h1 id="intro-title" className="text-heading-2 font-bold text-font-gray-900 lg:text-hero">
              가족이 함께 보는
              <br />
              우리집 냉장고
            </h1>
            <p className="mt-3 max-w-[290px] text-body-1 text-font-gray-700 sm:max-w-none lg:mt-5 lg:text-tutie-3">
              장 본 재료를 목록에 적어 두면, 냉장고를 열지 않아도 가족이 같은 목록을 봐요.
            </p>
            {/* 휴대폰 폭에서는 아래 고정 버튼이 대신한다 */}
            <StartLink testId="intro-start" className={button("primary", "md", "mt-6 hidden! h-14! w-44 text-tutie-3! lg:inline-flex!")} />
            <p className="mt-2 text-body-2 text-font-gray-700 lg:mt-3">
              로그인 없이 먼저 써 보고, <br className="sm:hidden" />
              로그인하면 가족과 함께 봐요
            </p>
          </div>

          <div aria-hidden="true" className="contents">
            {/* 재료 타일 ⑦: 휴대폰 뒤에서 퍼져 나온다 */}
            {TILES.map((t) => (
              <span
                key={t.image}
                style={{ "--sx": t.s[0], "--sy": `${t.s[1]}px`, "--lx": `${t.l[0]}%`, "--ly": `${t.l[1]}px` } as React.CSSProperties}
                className={`absolute size-16 items-center justify-center rounded-24 bg-background-gray-0 shadow-level-2 lg:right-auto lg:top-(--ly) lg:left-[calc(var(--lx)-48px)] lg:flex lg:size-24 ${
                  t.m ? `z-20 flex lg:z-0 ${t.m}` : "hidden"
                } stage:top-[calc(var(--sy)+var(--mid,0px))] stage:left-[calc(var(--sx)*1cqw-48px)] stage:translate-x-[calc((50-var(--sx))*1cqw*(1-var(--spread,0)))] stage:translate-y-[calc((312px-var(--sy))*(1-var(--spread,0)))] stage:opacity-[var(--spread,0)]`}
              >
                <Image src={`/ingredients/${t.image}.png`} alt="" width={64} height={64} loading="eager" className="size-10 object-contain lg:size-16" />
              </span>
            ))}

            {/* 휴대폰 ⑤ */}
            <div className="absolute top-[258px] left-1/2 z-10 -translate-x-1/2 lg:top-[400px] stage:translate-y-(--phone-y)">
              <PhoneFrame className="shadow-level-2 [--z:0.58] lg:[--z:0.8]">
                <ExpiringScreen result={result} tap={tap} />
                {/* 컷 4: 우리집 냉장고 화면이 오른쪽에서 밀려 들어온다 */}
                <div
                  className={`absolute inset-0 flex flex-col bg-background-gray-0 pt-6 transition-transform duration-300 ease-out ${
                    fridge ? "translate-x-0" : "translate-x-full"
                  }`}
                >
                  <FridgeScreen />
                </div>
              </PhoneFrame>
            </div>

            {/* 확대 카드 ⑥ */}
            <div className="absolute top-[440px] left-1/2 z-30 w-80 -translate-x-1/2 lg:top-[556px] lg:w-[400px] stage:translate-y-(--card-y) stage:scale-(--card-s) stage:opacity-(--card-o)">
              <TofuCard result={result} tap={tap} />
            </div>

            {/* 메이 ⑧ */}
            <Image
              src="/may/default.webp"
              alt=""
              width={240}
              height={240}
              unoptimized
              loading="eager"
              className="absolute right-[max(12px,calc(50%-240px))] bottom-6 z-40 size-[120px] lg:right-auto lg:bottom-auto lg:left-[77.5%] lg:top-[440px] lg:z-20 lg:size-60 stage:top-[calc(440px+var(--mid,0px))] stage:opacity-[var(--may,0)]"
            />

            {/* 내려 보라는 표시 ⑨ */}
            <div className="absolute right-12 bottom-8 hidden flex-col items-center gap-2 text-font-gray-700 stage:flex stage:opacity-(--text-o)">
              <span className="text-label-s font-semibold tracking-[0.3em]">SCROLL</span>
              <span className="flex h-9 w-6 justify-center rounded-full border-2 border-current pt-1.5">
                <span className="h-2 w-0.5 animate-wheel rounded-full bg-current" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
