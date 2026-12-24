"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Icon } from "../components";
import { focusRing } from "../ui";
import { SectionHead } from "./section-head";

// L-5 이런 순간에 써요: 상황 6개. 후기가 아니다 (별점·이름·따옴표·"저는…" 말투를 쓰지 않는다)

const MOMENTS: { image: string; title: [string, string]; body: [string, string, string] }[] = [
  {
    image: "/may/default.webp",
    title: ["장보기 주문을", "누르기 직전에"],
    body: [
      "신선실은 떠오르는데 냉동실은 가물가물할 때가 있어요. 주문하기 전에 목록을 한 번 열어 보면, ",
      "냉장고 문을 열지 않아도 무엇이 있는지",
      " 구분별로 볼 수 있어요.",
    ],
  },
  {
    image: "/ingredients/sauce-bottle.png",
    title: ["마트 소스 코너", "앞에 섰을 때"],
    body: [
      "같은 소스가 집에 있었는지 헷갈리는 순간이에요. 이름을 검색하면 집에 있는지와 남은 날이 나와요. ",
      "있는 건 두고 없는 것만",
      " 살 것에 담으면 돼요.",
    ],
  },
  {
    image: "/ingredients/pork.png",
    title: ["해 먹으려던 고기가", "자꾸 미뤄질 때"],
    body: [
      "이번 주말에, 다음 주말에 하다 보면 있는 줄 알면서도 잊게 돼요. 유통기한을 적어 두면 ",
      "7일 전부터 맨 위에 올라와서",
      " 다 쓰거나 치울 때까지 보여요.",
    ],
  },
  {
    image: "/may/soon.webp",
    title: ["금요일 밤", "주말 메뉴를 정할 때"],
    body: [
      "알림을 켜 두면 곧 기한이 끝나는 재료가 몇 개인지 금요일 밤에 알려드려요. 눌러서 바로 확인하고, ",
      "그 재료부터 주말 메뉴에",
      " 넣어 보세요.",
    ],
  },
  {
    image: "/may/recommend.webp",
    title: ["퇴근길에", "뭐 먹을지 고민될 때"],
    body: [
      "배달 앱을 열기 전에 요리 탭을 먼저 열어 보세요. ",
      "지금 재료로 만들 수 있는 요리",
      "가 재료를 많이 갖춘 순서로 나와요. 만드는 법은 유튜브 검색으로 이어져요.",
    ],
  },
  {
    image: "/ingredients/egg.png",
    title: ["가끔 요리하는 가족이", "마지막 계란을 썼을 때"],
    body: [
      "다 썼다고 따로 말하지 않아도 돼요. '다 썼어요'를 누르면 살 것에 담기고, ",
      "장 보는 가족도 같은 목록에서",
      " 누가 다 썼는지 봐요.",
    ],
  },
];
const COUNT = MOMENTS.length;
const SWIPE_PX = 48;

/** 가운데 카드에서 몇 칸 떨어져 있는지. 끝과 처음이 이어지게 -2~3 으로 돈다 */
const distance = (i: number, at: number) => ((i - at + COUNT + 2) % COUNT) - 2;

export function Moments() {
  const [at, setAt] = useState(0);
  const touchX = useRef<number | null>(null);
  const go = (step: number) => setAt((now) => (now + step + COUNT) % COUNT);
  const arrow = `flex size-12 items-center justify-center rounded-full border border-border-gray-300 bg-background-gray-0 text-icon-gray-900 transition-colors hover:bg-background-gray-50 active:bg-background-gray-100 ${focusRing}`;

  return (
    <section aria-labelledby="moments-title" className="flex flex-col items-center overflow-hidden py-16 lg:py-20">
      <div className="px-4">
        <SectionHead id="moments-title" icon="home" label="생활 속 장면" title="프리지메이트," accent="이런 순간에 써요">
          도움이 되는 상황을 예로 들었어요. <br className="sm:hidden" />
          실제 후기가 아니에요.
        </SectionHead>
      </div>

      <div
        role="group"
        aria-roledescription="넘겨 보는 카드"
        aria-labelledby="moments-title"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          else if (e.key === "ArrowLeft") go(-1);
        }}
        className="mt-8 flex w-full flex-col items-center gap-6 lg:mt-10"
      >
        {/* 카드를 모두 같은 칸에 겹쳐 두고 옆으로 민다. 높이는 가장 긴 카드에 맞는다 */}
        <ul
          className="grid w-[310px] touch-pan-y [--step:326px] lg:w-[720px] lg:[--step:736px]"
          onTouchStart={(e) => {
            touchX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const moved = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(moved) >= SWIPE_PX) go(moved < 0 ? 1 : -1);
          }}
        >
          {MOMENTS.map((m, i) => {
            const d = distance(i, at);
            const near = Math.abs(d) <= 1;
            return (
              <li
                key={m.title[0]}
                // 처음 보일 때 양옆 카드가 가운데 카드 뒤에서 갈라져 나온다
                data-reveal={i === 0 ? "up" : i === 1 || i === COUNT - 1 ? "side" : undefined}
                onClick={() => near && d !== 0 && go(d)}
                style={{ transform: `translateX(calc(${d} * var(--step)))`, "--from": `calc(${i === 1 ? -0.7 : 0.7} * var(--step))` } as React.CSSProperties}
                // 옆 카드는 글이 화면 끝에서 잘리므로 내용을 흐리게 한다
                // 두 칸 넘게 떨어진 카드는 투명하다. 끝에서 끝으로 돌 때는 내내 투명해서 가로지르는 게 보이지 않는다
                aria-hidden={d !== 0}
                className={`col-start-1 row-start-1 flex min-h-[380px] flex-col items-center rounded-24 bg-background-gray-50 px-6 py-7 text-center transition-[transform,opacity] duration-300 ease-out lg:min-h-[400px] lg:px-12 lg:py-10 *:transition-opacity *:duration-300 ${
                  near ? "" : "opacity-0"
                } ${d === 0 ? "" : "cursor-pointer *:opacity-20"}`}
              >
                <Image
                  src={m.image}
                  alt=""
                  width={120}
                  height={120}
                  unoptimized={m.image.endsWith(".webp")}
                  className="size-24 object-contain"
                />
                <h3 className="mt-4 text-tutie-2 font-semibold text-font-gray-900 lg:mt-6 lg:text-heading-4">
                  {m.title[0]}
                  <br />
                  {m.title[1]}
                </h3>
                <p className="mt-3 max-w-[520px] text-body-1 text-font-gray-700 lg:mt-5">
                  {m.body[0]}
                  <strong className="font-semibold text-font-gray-900">{m.body[1]}</strong>
                  {m.body[2]}
                </p>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-8">
          <button type="button" aria-label="이전 상황" onClick={() => go(-1)} className={arrow}>
            <Icon name="arrow_back_ios_new" size={20} />
          </button>
          <span aria-live="polite" aria-atomic="true" className="text-label-l font-semibold text-font-gray-900 tabular-nums">
            {at + 1} / {COUNT}
            <span className="sr-only">
              {" "}
              {MOMENTS[at].title.join(" ")}
            </span>
          </span>
          <button type="button" aria-label="다음 상황" onClick={() => go(1)} className={arrow}>
            <Icon name="arrow_forward_ios" size={20} />
          </button>
        </div>
      </div>
    </section>
  );
}
