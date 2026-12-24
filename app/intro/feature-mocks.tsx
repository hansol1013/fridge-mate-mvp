"use client";

import Image from "next/image";
import { useState } from "react";
import { itemIcon } from "@/lib/item-emoji";
import { focusRing } from "../ui";
import {
  CookScreen,
  ExpiringScreen,
  NotifyScreen,
  PhoneFrame,
  RECEIPT_FOODS,
  ReceiptScreen,
  SearchScreen,
  ShoppingScreen,
} from "./app-screens";
import { delay } from "./delay";
import { usePlayer, useReduced, useSeen } from "./motion";

// L-3·L-4 카드 속 움직이는 그림. 휴대폰은 카드 아래 끝에 걸쳐 잘린다.

/** 반쪽 카드: 남은 높이를 채우고 넘치는 휴대폰을 자른다 */
const crop = "mt-6 flex min-h-0 flex-1 items-start justify-center overflow-hidden lg:mt-8";
const halfPhone = "[--z:0.635] lg:[--z:0.8]";

/* ---------- 영수증으로 남기기 ---------- */

// 0 읽기 전 · 1~5 식품이 한 줄씩 켜짐(300ms 간격) · 6 다 읽음. 다 읽고 3초 쉰다
const RECEIPT_STEPS = [0, 600, 900, 1200, 1500, 1800, 2100] as const;
const RECEIPT_LOOP = 5100;
const LINE_H = 38; // 영수증 한 줄 높이 + 사이

export function ReceiptMock() {
  const { ref, step } = usePlayer(RECEIPT_STEPS, RECEIPT_LOOP);
  const read = Math.min(step, RECEIPT_FOODS.length);
  const scanning = step >= 1 && step <= RECEIPT_FOODS.length;
  return (
    <div ref={ref} aria-hidden="true" className="mt-6 flex min-h-0 flex-1 items-start justify-center overflow-hidden lg:absolute lg:inset-0 lg:mt-0 lg:block">
      {/* 종이 영수증 (PC만). 스크롤한 만큼 아래에서 뽑혀 나온다. 가게 이름·날짜·가격은 넣지 않는다 */}
      <div
        data-scrub="print"
        className="translate-y-[calc((1-var(--p,1))*288px)] absolute top-[312px] left-14 hidden h-[320px] w-[336px] bg-background-gray-0 px-4 pt-5 shadow-level-2 lg:block">
        <p className="text-center text-label-l font-semibold text-font-gray-900">영수증</p>
        <div className="relative mt-2 flex flex-col gap-1.5">
          {RECEIPT_FOODS.map((f, i) => (
            <span
              key={f.name}
              className={`flex h-8 items-center justify-between rounded-8 px-2.5 text-body-2 text-font-gray-900 transition-colors duration-300 ${
                i < read ? "bg-primary-50" : ""
              }`}
            >
              {f.text}
              <span className="h-2 w-11 rounded-full bg-gray-200" />
            </span>
          ))}
          <span className="flex h-8 items-center justify-between px-2.5 text-body-2 text-font-gray-700">
            주방 세제
            <span className="h-2 w-11 rounded-full bg-gray-200" />
          </span>
          {/* 읽는 선 */}
          <span
            style={{ transform: `translateY(${read * LINE_H}px)` }}
            className={`absolute -inset-x-2 -top-1 h-0.5 rounded-full bg-primary-300 ease-linear ${
              scanning ? "opacity-100 transition-transform duration-300" : "opacity-0"
            }`}
          />
        </div>
      </div>
      <div className="lg:absolute lg:top-[50px] lg:right-[50px]">
        <PhoneFrame reveal className="[--z:0.635] lg:[--z:0.853]">
          <ReceiptScreen read={read} />
        </PhoneFrame>
      </div>
    </div>
  );
}

/* ---------- 직접 고르기: 눌러 볼 수 있다 ---------- */

const PICKS = ["양파", "대파", "다진마늘", "감자", "당근", "애호박", "양배추", "청양고추", "두부", "계란", "우유", "만두"];
const MOBILE_PICKS = 8;
const AUTO = ["양파", "대파", "감자", "당근"];
const REDUCED_PICKS = ["양파", "대파", "감자"];
// 1.2초마다 하나씩, 4개가 켜지면 2초 쉬고 처음부터
const PICK_STEPS = [0, 1200, 2400, 3600, 4800] as const;
const PICK_LOOP = 6800;

export function PickDemo() {
  const { ref, step } = usePlayer(PICK_STEPS, PICK_LOOP);
  const reduced = useReduced();
  // 누르거나 마우스를 올리면 자동 움직임이 멈추고, 그때 켜진 것부터 이어서 고른다
  const [manual, setManual] = useState<string[] | null>(null);
  const picked = manual ?? (reduced ? REDUCED_PICKS : AUTO.slice(0, step));
  const freeze = () => setManual((m) => m ?? picked);

  return (
    <div
      ref={ref}
      role="group"
      aria-label="재료 골라 보기 (예시)"
      onPointerEnter={(e) => e.pointerType === "mouse" && freeze()}
      onFocus={freeze}
      className="mt-6 grid grid-cols-4 gap-2 lg:mt-8 xl:mt-auto"
    >
      {PICKS.map((name, i) => {
        const on = picked.includes(name);
        const src = itemIcon(name, "신선").src;
        return (
          <button
            key={name}
            type="button"
            data-reveal="pop"
            style={delay((i % 4) * 60 + Math.floor(i / 4) * 90)}
            aria-pressed={on}
            onClick={() =>
              setManual((m) => {
                const now = m ?? picked;
                return now.includes(name) ? now.filter((n) => n !== name) : [...now, name];
              })
            }
            className={`h-18 flex-col items-center justify-center gap-0.5 rounded-16 border text-label-s font-medium text-font-gray-900 transition-colors duration-200 ${focusRing} ${
              on ? "border-primary-800 bg-primary-50" : "border-border-gray-200 bg-background-gray-0"
            } ${i < MOBILE_PICKS ? "flex" : "hidden lg:flex"}`}
          >
            {src && <Image src={src} alt="" width={36} height={36} className="size-9 object-contain" />}
            {name}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- 곧 기한이 끝나요 · 금요일 밤 알림 ---------- */

const SOON_STEPS = [0, 1500, 1900] as const; // 그대로 · 누름 · 치움

export function SoonMock() {
  const { ref, step } = usePlayer(SOON_STEPS);
  return (
    <div ref={ref} className={crop}>
      <PhoneFrame reveal className={halfPhone}>
        <ExpiringScreen result={step >= 2 ? "after" : "before"} tap={step === 1} />
      </PhoneFrame>
    </div>
  );
}

export function NotifyMock() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={crop}>
      <PhoneFrame reveal className={halfPhone}>
        <NotifyScreen arrived={seen} />
      </PhoneFrame>
    </div>
  );
}

/* ---------- 요리 · 살 것 · 검색 (어두운 묶음) ---------- */

export function CookMock() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className="mt-6 flex min-h-0 flex-1 items-start justify-center overflow-hidden lg:mt-0 lg:flex-none lg:pt-[50px]">
      <PhoneFrame reveal tone="light" className="[--z:0.741] lg:[--z:0.853]">
        <CookScreen shown={seen} />
      </PhoneFrame>
    </div>
  );
}

const SHOP_STEPS = [0, 1500] as const;

export function ShoppingMock() {
  const { ref, step } = usePlayer(SHOP_STEPS);
  return (
    <div ref={ref} className={crop}>
      <PhoneFrame reveal tone="light" className={halfPhone}>
        <ShoppingScreen bought={step >= 1} />
      </PhoneFrame>
    </div>
  );
}

const SEARCH_WORD = "굴소스";
const SEARCH_STEPS = [0, 700, 1000, 1300, 1700] as const; // 빈 칸 · 굴 · 굴소 · 굴소스 · 결과

export function SearchMock() {
  const { ref, step } = usePlayer(SEARCH_STEPS);
  return (
    <div ref={ref} className={crop}>
      <PhoneFrame reveal tone="light" className={halfPhone}>
        <SearchScreen typed={SEARCH_WORD.slice(0, step)} found={step >= SEARCH_STEPS.length - 1} />
      </PhoneFrame>
    </div>
  );
}
