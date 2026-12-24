"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../components";
import { focusRing } from "../ui";
import { useReduced } from "./motion";
import { SectionHead } from "./section-head";

// L-2 숫자: 우리 설문 13명의 실제 답 (docs/02_interview.md). 앱 사용자 수·실적·후기처럼 보이지 않게 "13명 중"을 어느 폭에서도 빼지 않고, 답한 사람 수를 늘려 적지 않는다

const STATS = [
  {
    image: "milk",
    tint: "to-primary-50",
    count: 8,
    title: ["냉장고를 안 보고", "장 보러 갔어요"],
    body: "냉장고를 열어 본 사람은 5명, 목록을 적은 사람은 1명이었어요.",
  },
  {
    image: "sauce-bottle",
    tint: "to-tint-peach",
    count: 7,
    title: ["집에 있는 걸", "또 샀어요"],
    body: "모두 한 달 안에 있었던 일이에요. 그중 2명은 이번 주에 그랬어요.",
  },
  {
    image: "napa-cabbage",
    tint: "to-tint-green",
    count: 10,
    title: ["결국 못 먹고", "버렸어요"],
    body: "한 달 안에 버린 사람이에요. 그중 5명은 이번 주에 버렸어요.",
  },
  {
    image: "pork",
    tint: "to-tint-pink",
    count: 9,
    title: ["해 먹으려고 산", "재료였어요"],
    body: "충동구매가 아니라, 요리하려고 계획해서 산 재료를 버렸어요.",
  },
  {
    image: "cheese",
    tint: "to-tint-yellow",
    count: 6,
    title: ["냉장고를 정리하다가", "발견했어요"],
    body: "알림이나 메모를 보고 알게 된 사람은 한 명도 없었어요.",
  },
  {
    image: "carrot",
    tint: "to-tint-orange",
    count: 4,
    title: ["뭐가 있는지", "잊어버려요"],
    body: "재료를 사서 버리기까지 가장 번거롭거나 아까웠던 점으로 제일 많이 골랐어요.",
  },
];
const PEOPLE = 13;
/** 같은 카드 묶음을 세 번 이어 둔다. 가운데 묶음 둘레만 보여 주면 양쪽으로 끝없이 이어진다 */
const COPIES = [0, 1, 2];
const PX_PER_SECOND = 47;
/** 손으로 넘긴 뒤 이만큼 가만히 있으면 다시 흐른다 */
const RESUME_MS = 2000;
/** 넘기던 것이 이만큼 멎으면 가운데 묶음으로 몰래 돌려놓는다. 넘기는 중에 돌리면 휴대폰에서 미끄러짐이 끊긴다 */
const SETTLED_MS = 150;

/** 카드 묶음 하나의 길이(px) */
const loopOf = (track: HTMLElement) =>
  (track.children[STATS.length] as HTMLElement).offsetLeft - (track.children[0] as HTMLElement).offsetLeft;
/** 끝에 닿지 않게 가운데 묶음 둘레로 옮긴 자리. 보이는 모습은 같다 */
const centered = (pos: number, loop: number) => (pos < loop / 2 ? pos + loop : pos > loop * 1.5 ? pos - loop : pos);

/** 실제 스크롤이라 손가락·트랙패드·키보드로도 넘어간다. 보이는 동안만 흐르고, 만지거나 가리키는 동안은 멈춘다 */
function useDrift(stopped: boolean) {
  const boxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const resumeAt = useRef(0);
  const reduced = useReduced();

  useEffect(() => {
    const box = boxRef.current;
    const track = trackRef.current;
    if (!box || !track || reduced) return;
    let frame = 0;
    let last = 0;
    let pos = 0;
    let written = -1; // 우리가 마지막으로 옮긴 자리. 다르면 사람이 넘긴 것
    let visible = false;
    let hover = false;
    let touching = false;
    let movedAt = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(now - last, 50); // 다른 탭에 갔다 와도 건너뛰지 않게
      last = now;
      if (Math.abs(box.scrollLeft - written) > 1) {
        if (written >= 0) {
          movedAt = now;
          resumeAt.current = now + RESUME_MS;
        }
        written = pos = box.scrollLeft;
        track.style.transform = "";
      }
      if (touching || now - movedAt < SETTLED_MS) return;
      const waiting = stopped || hover || now < resumeAt.current || box.matches(":focus-visible");
      const next = centered(waiting ? pos : pos + (PX_PER_SECOND * dt) / 1000, loopOf(track));
      if (next === pos) return;
      pos = next;
      box.scrollLeft = pos;
      written = box.scrollLeft;
      // 스크롤은 한 칸(px)씩만 움직여서, 남는 소수만큼 밀어 부드럽게 한다
      track.style.transform = `translateX(${written - pos}px)`;
    };
    const io = new IntersectionObserver((entries) => {
      const now = entries[entries.length - 1].isIntersecting;
      if (now === visible) return;
      visible = now;
      cancelAnimationFrame(frame);
      if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    io.observe(box);

    const abort = new AbortController();
    const on = (type: string, run: (e: Event) => void) =>
      box.addEventListener(type, run, { passive: true, signal: abort.signal });
    // 휴대폰은 누르면 "가리킴"이 남으므로 마우스일 때만 본다
    on("pointerenter", (e) => {
      if ((e as PointerEvent).pointerType === "mouse") hover = true;
    });
    on("pointerleave", () => {
      hover = false;
    });
    on("touchstart", () => {
      touching = true;
    });
    const release = () => {
      touching = false;
      movedAt = performance.now();
      resumeAt.current = movedAt + RESUME_MS;
    };
    on("touchend", release);
    on("touchcancel", release);

    return () => {
      abort.abort();
      io.disconnect();
      cancelAnimationFrame(frame);
      track.style.transform = "";
    };
  }, [reduced, stopped]);

  /** 버튼으로 한 장씩 넘기기 */
  const go = (step: 1 | -1) => {
    const box = boxRef.current;
    const track = trackRef.current;
    if (!box || !track) return;
    resumeAt.current = performance.now() + RESUME_MS;
    if (!reduced) box.scrollLeft = centered(box.scrollLeft, loopOf(track));
    // 움직임 줄이기면 가운데 묶음만 남으므로 그 묶음에서 한 장 폭을 잰다
    const [a, b] = [track.children[STATS.length], track.children[STATS.length + 1]] as HTMLElement[];
    box.scrollBy({ left: step * (b.offsetLeft - a.offsetLeft), behavior: reduced ? "auto" : "smooth" });
  };

  return { boxRef, trackRef, go };
}

export function Stats() {
  const [stopped, setStopped] = useState(false);
  const { boxRef, trackRef, go } = useDrift(stopped);

  const button = `flex h-12 items-center justify-center rounded-full border border-border-gray-300 bg-background-gray-0 text-label-l font-semibold text-font-gray-900 transition-colors hover:bg-background-gray-50 active:bg-background-gray-100 ${focusRing}`;

  return (
    <section aria-labelledby="stats-title" className="flex flex-col items-center py-16 lg:py-24">
      <div className="px-4">
        <SectionHead id="stats-title" icon="forum" label="우리가 들은 이야기" title="있는 재료를" accent="버리고, 또 사고 있어요">
          주변 사람 {PEOPLE}명에게 냉장고 이야기를 물었어요.
        </SectionHead>
      </div>
      <Image
        src="/icon-512.png"
        alt=""
        width={168}
        height={168}
        data-reveal="pop"
        className="mt-9 size-28 rotate-12 rounded-[23%] shadow-app-icon lg:mt-14 lg:size-42"
      />
      <div
        ref={boxRef}
        role="group"
        aria-label="설문 답 카드, 옆으로 넘겨 볼 수 있어요"
        tabIndex={0}
        data-reveal="up"
        className={`mt-16 w-full overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${focusRing}`}
      >
        <ul ref={trackRef} className="flex w-max gap-3 motion-safe:will-change-transform px-4 lg:gap-4 lg:px-8">
          {COPIES.map((copy) =>
            STATS.map((s) => (
              <li
                key={`${copy}-${s.image}`}
                // 화면에 주로 보이는 가운데 묶음만 읽힌다
                aria-hidden={copy !== 1}
                data-needs-js={copy !== 1 || undefined}
                className={`relative h-[370px] w-70 shrink-0 overflow-hidden rounded-24 bg-linear-to-b from-background-gray-0 from-25% ${s.tint} p-6 lg:h-[460px] lg:w-90 lg:p-8 ${
                  copy !== 1 ? "motion-reduce:hidden" : ""
                }`}
              >
                <h3 className="text-tutie-2 font-bold text-font-gray-900 lg:text-heading-4">
                  {s.title[0]} <br />
                  {s.title[1]}
                </h3>
                <p className="mt-3 text-body-1 text-font-gray-700 lg:mt-4 lg:text-tutie-3">{s.body}</p>
                <p className="absolute bottom-6 left-6 text-body-1 text-font-gray-700 lg:bottom-8 lg:left-8">
                  {PEOPLE}명 중{" "}
                  <strong className="mt-2 block text-hero leading-none font-bold text-primary-800 lg:text-stat">
                    {s.count}
                    <span className="ml-1 text-tutie-2 lg:text-heading-4">명</span>
                  </strong>
                </p>
                <Image
                  src={`/ingredients/${s.image}.png`}
                  alt=""
                  width={128}
                  height={128}
                  className="absolute right-5 bottom-5 size-24 object-contain lg:right-6 lg:bottom-6 lg:size-32"
                />
              </li>
            )),
          )}
        </ul>
      </div>
      <div data-needs-js className="mt-6 flex items-center gap-3 lg:mt-8">
        <button type="button" aria-label="이전 카드" onClick={() => go(-1)} className={`${button} w-12`}>
          <Icon name="arrow_back_ios_new" size={20} />
        </button>
        {/* 저절로 움직이는 것은 멈출 수 있어야 한다. 움직임 줄이기면 처음부터 멈춰 있어 이 버튼이 없다 */}
        <button
          type="button"
          onClick={() => setStopped((now) => !now)}
          className={`${button} gap-2 px-5 motion-reduce:hidden`}
        >
          <Icon name={stopped ? "play_arrow" : "pause"} size={20} />
          {stopped ? "카드 움직이기" : "카드 멈추기"}
        </button>
        <button type="button" aria-label="다음 카드" onClick={() => go(1)} className={`${button} w-12`}>
          <Icon name="arrow_forward_ios" size={20} />
        </button>
      </div>
    </section>
  );
}
