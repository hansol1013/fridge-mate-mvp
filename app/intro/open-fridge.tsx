"use client";

import Image from "next/image";
import { Icon } from "../components";
import { button } from "../ui";
import { useSeen } from "./motion";
import { StartLink } from "./start-link";

// L-7 마지막 칸: 불 켜진 냉장고 (Figma 컴포넌트 "랜딩/열린 냉장고" 366:1418, 640×680).
// 칸이 보이면 냉장고 속과 뒤 불빛이 한 번 켜진다. 메이는 "냉장고 문이 열리면 불을 켜는 작은 요정"

const outer = (y: number) => 330 + (y - 330) * 1.088; // 앞으로 열린 문의 바깥쪽은 더 크게 보인다
const BINS = [176, 346, 516];
const SHELVES = [196, 376];
const HINGES = [78, 430];
const DRAWERS = [22, 214];

// 재료: 가운데 x, 바닥 y, 크기
const ITEMS: [string, number, number, number][] = [
  ["milk", 78, 192, 82],
  ["kimchi", 166, 192, 80],
  ["cheese", 256, 192, 80],
  ["tofu", 344, 192, 80],
  ["tomato", 68, 372, 78],
  ["green-onion", 352, 372, 92],
  ["carrot", 72, 536, 88],
  ["cabbage", 160, 536, 86],
  ["zucchini", 262, 536, 88],
  ["broccoli", 350, 536, 84],
  ["egg", 524, 200, 82],
  ["apple", 524, 374, 82],
  ["strawberry", 524, 550, 84],
];

/** 토큰 색 그라데이션 한 단계 */
const Stop = ({ at, color, opacity }: { at: number; color: string; opacity?: number }) => (
  <stop offset={at} style={{ stopColor: `var(--color-${color})`, stopOpacity: opacity }} />
);

function Back({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 640 680" width={640} height={680} className="absolute inset-0 overflow-visible">
      <defs>
        <linearGradient id="fr-door" gradientUnits="userSpaceOnUse" x1="434" x2="614" y1="0" y2="0">
          <Stop at={0} color="gray-400" />
          <Stop at={0.12} color="gray-200" />
          <Stop at={1} color="gray-50" />
        </linearGradient>
        {/* 냉장고 안쪽의 따뜻한 흰색은 그림에만 쓰는 색이라 토큰이 아니다 */}
        <linearGradient id="fr-panel" gradientUnits="userSpaceOnUse" x1="448" x2="600" y1="0" y2="0">
          <stop offset="0" stopColor="#F3EBD8" />
          <stop offset=".3" stopColor="#FFFBEF" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="fr-body">
          <Stop at={0} color="gray-50" />
          <Stop at={0.5} color="gray-200" />
          <Stop at={1} color="gray-300" />
        </linearGradient>
        <linearGradient id="fr-inside">
          <stop offset="0" stopColor="#EDE6D3" />
          <stop offset=".08" stopColor="#FBF6E8" />
          <stop offset=".92" stopColor="#FBF6E8" />
          <stop offset="1" stopColor="#EDE6D3" />
        </linearGradient>
        <linearGradient id="fr-wall" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6D9" />
          <stop offset=".5" stopColor="#FFFDF5" />
          <Stop at={1} color="primary-50" />
        </linearGradient>
        <radialGradient id="fr-lamp" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(210 74) scale(160 104)">
          <stop offset="0" stopColor="#FFD766" stopOpacity=".75" />
          <stop offset="1" stopColor="#FFD766" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fr-shelf">
          <Stop at={0} color="primary-200" />
          <Stop at={0.5} color="primary-100" />
          <Stop at={1} color="primary-200" />
        </linearGradient>
        <linearGradient id="fr-shade" x2="0" y2="1">
          <stop offset="0" stopColor="#6B7FA8" stopOpacity=".2" />
          <stop offset="1" stopColor="#6B7FA8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M452 32L596 6Q630 0 630 36V680H452Z" className="fill-gray-400" />
      <path d="M434 38L582 11Q614 6 614 40V680H434Z" fill="url(#fr-door)" />
      <path d="M448 54L578 31Q600 27 600 50V680H448Z" fill="url(#fr-panel)" strokeWidth="2" className="stroke-gray-300" />
      <rect y="24" width="420" height="700" rx="34" fill="url(#fr-body)" />
      <rect x="1.5" y="25.5" width="417" height="697" rx="32.5" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="3" />
      <rect x="12" y="36" width="396" height="690" rx="24" className="fill-gray-400" />
      <rect x="16" y="40" width="388" height="690" rx="20" fill="url(#fr-inside)" />
      <path d="M16 60Q16 40 36 40H384Q404 40 404 60L376 74H44Z" fill="#fff" />
      <rect x="44" y="74" width="332" height="640" fill="url(#fr-wall)" />
      <path
        d="M50 74H370A160 104 0 0 1 50 74Z"
        fill="url(#fr-lamp)"
        className={`transition-opacity duration-600 ${lit ? "opacity-100" : "opacity-0"}`}
      />
      <rect x="134" y="50" width="152" height="12" rx="6" fill="#FFE9A8" />
      <rect x="140" y="53" width="140" height="5" rx="2.5" fill="#fff" />
      {SHELVES.map((s) => (
        <g key={s}>
          <path d={`M44 ${s - 18}H376L404 ${s}H16Z`} fillOpacity=".75" className="fill-primary-100" />
          <path d={`M44 ${s - 18}H376`} stroke="#fff" strokeWidth="1.5" />
          <rect x="16" y={s} width="388" height="9" fill="url(#fr-shelf)" />
          <rect x="16" y={s} width="388" height="2" fill="#fff" />
          <rect x="16" y={s + 9} width="388" height="18" fill="url(#fr-shade)" />
        </g>
      ))}
      {BINS.map((b) => (
        <path
          key={b}
          d={`M452 ${b - 10}L596 ${outer(b - 10)}V${outer(b + 40)}L452 ${b + 40}Z`}
          fillOpacity=".55"
          className="fill-primary-100"
        />
      ))}
    </svg>
  );
}

function Front() {
  return (
    <svg viewBox="0 0 640 680" width={640} height={680} className="absolute inset-0 overflow-visible">
      <defs>
        <linearGradient id="fr-hinge">
          <Stop at={0} color="gray-300" />
          <stop offset=".4" stopColor="#fff" />
          <Stop at={1} color="gray-400" />
        </linearGradient>
      </defs>
      {DRAWERS.map((x) => (
        <g key={x}>
          <rect x={x} y="500" width="184" height="190" rx="12" fill="#fff" fillOpacity=".62" stroke="#fff" strokeWidth="2" />
          <rect x={x} y="500" width="184" height="14" rx="7" className="fill-primary-100" />
          <rect x={x + 58} y="530" width="68" height="10" rx="5" className="fill-primary-200" />
        </g>
      ))}
      {BINS.map((b) => (
        <g key={b}>
          <path
            d={`M446 ${b}L602 ${outer(b)}V${outer(b + 46)}Q602 ${outer(b + 52)} 595 ${outer(b + 52) - 1}L453 ${b + 52}Q446 ${b + 52} 446 ${b + 46}Z`}
            fillOpacity=".72"
            className="fill-primary-100"
          />
          <path d={`M446 ${b}L602 ${outer(b)}V${outer(b) + 8}L446 ${b + 8}Z`} fill="#fff" />
        </g>
      ))}
      {HINGES.map((y) => (
        <g key={y}>
          <rect x="412" y={y + 6} width="30" height="28" rx="4" className="fill-gray-400" />
          <rect x="420" y={y} width="14" height="40" rx="5" fill="url(#fr-hinge)" />
          <path d={`M420 ${y + 13}H434M420 ${y + 27}H434`} strokeWidth="1.5" className="stroke-gray-500" />
        </g>
      ))}
    </svg>
  );
}

export function FinalCta() {
  const { ref, seen } = useSeen<HTMLElement>();
  return (
    <section
      ref={ref}
      aria-labelledby="last-title"
      className="relative h-[656px] overflow-hidden min-[390px]:h-[712px] bg-gray-900 lg:h-[640px]"
    >
      <div className="relative mx-auto flex h-full max-w-[1200px] flex-col items-center lg:flex-row lg:items-start lg:justify-between lg:px-8 min-[1300px]:px-0">
        <div className="relative z-10 flex w-full max-w-2xl flex-col items-center px-4 pt-16 text-center lg:w-auto lg:items-start lg:px-0 lg:pt-44 lg:text-left">
          <p className="flex items-center gap-2 text-label-l font-semibold text-primary-200">
            <Icon name="shopping_basket" />
            장 보고 온 날부터
          </p>
          <h2 id="last-title" className="mt-2 text-heading-4 font-semibold text-font-w-gray-0 lg:text-heading-1">
            오늘 장 본 재료부터
            <br />
            목록에 적어 볼까요?
          </h2>
          <div id="intro-last-start" className="mt-6 w-full lg:w-auto">
            <StartLink testId="intro-start-bottom" className={button("primary", "md", "w-full lg:h-14! lg:w-44 lg:text-tutie-3!")} />
          </div>
          <p className="mt-3 text-body-2 text-font-w-gray-300">
            로그인 없이 먼저 써 보고, <br className="sm:hidden" />
            로그인하면 가족과 함께 봐요
          </p>
        </div>

        {/* 꾸미는 그림. 640×680 으로 그린 뒤 화면 폭에 맞춰 줄인다 */}
        <div
          aria-hidden="true"
          className="relative mt-9 h-[680px] w-[640px] shrink-0 select-none [zoom:0.52] min-[390px]:[zoom:0.6] lg:mt-11 lg:[zoom:0.9] xl:-mr-12 xl:[zoom:1]"
        >
          <div
            className={`absolute -top-[204px] -left-[180px] h-[960px] w-[1000px] rounded-full bg-radial from-[rgb(255_219_115/0.55)] via-[rgb(255_204_89/0.18)] via-35% to-transparent to-70% transition-opacity duration-600 ${
              seen ? "opacity-100" : "opacity-0"
            }`}
          />
          <div className={`absolute inset-0 transition-[filter] duration-600 ${seen ? "brightness-100" : "brightness-50"}`}>
            <Back lit={seen} />
            {ITEMS.map(([image, x, y, size], i) => (
              <Image
                key={image}
                src={`/ingredients/${image}.png`}
                alt=""
                width={size}
                height={size}
                // 불이 켜진 뒤 하나씩 선반에 내려앉는다
                className={`absolute object-contain ${seen ? "motion-safe:animate-drop" : "opacity-0"}`}
                style={{ left: x - size / 2, top: y - size * 0.94, width: size, height: size, animationDelay: `${350 + i * 80}ms` }}
              />
            ))}
            <Image
              src="/may/default.webp"
              alt=""
              width={166}
              height={166}
              unoptimized
              className="absolute top-[208px] left-[127px] size-[166px] motion-safe:animate-float"
            />
            <Front />
          </div>
        </div>
      </div>
    </section>
  );
}
