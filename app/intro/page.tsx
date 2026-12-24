import type { Metadata } from "next";
import Link from "next/link";
import { LogoHorizontal } from "../logo";
import { textLink } from "../ui";
import { Faq } from "./faq";
import { CareFeatures, CookFeatures } from "./features";
import { Hero } from "./hero";
import { Moments } from "./moments";
import { FinalCta } from "./open-fridge";
import { container } from "./section-head";
import { ScrollMotion } from "./scroll-motion";
import { BottomStart, SiteNav } from "./site-nav";
import { StartLink } from "./start-link";
import { Stats } from "./stats";

// 처음 들어오는 사람을 위한 랜딩 (2026-12-24 다시 짬). 냉장고(/)와 따로 /intro 에 둔다.
// 칸 순서·문구·움직임의 근거: docs/12_landing-storyboard.md (사용자 승인 2026-12-24)
// 로그인 없이 보이고, 개인정보는 받지 않는다. [시작하기] → 재료 고르기(/items/new)

const TITLE = "프리지메이트 — 가족이 함께 보는 우리집 냉장고";
const DESCRIPTION =
  "장 본 재료를 유통기한과 함께 목록에 적어 두면, 냉장고를 열지 않아도 가족이 같은 목록을 보고 기한이 다가온 재료부터 챙겨요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    locale: "ko_KR",
    siteName: "프리지메이트",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function IntroPage() {
  return (
    // 앱 화면(가운데 좁은 칸)과 달리 화면 전체를 쓴다. 랜딩 예외: 07_design-rules.md "랜딩 예외"
    // 창이 아니라 이 상자가 스크롤된다. 안쪽을 overflow-hidden 으로 감싸면 첫 화면 고정(sticky)이 풀린다
    <div
      data-intro-scroll
      className="fixed inset-0 z-40 overflow-x-hidden overflow-y-auto bg-background-gray-0 break-keep motion-safe:scroll-smooth"
    >
      {/* 자바스크립트가 꺼져 있으면 움직임이 끝난 장면을 보여 준다 */}
      <noscript>
        <style>{"[data-intro-scroll] .opacity-0{opacity:1!important}[data-intro-scroll] .brightness-50{filter:none!important}[data-intro-scroll] [data-needs-js]{display:none!important}"}</style>
      </noscript>
      <div id="top" />
      <SiteNav />
      <main>
        <Hero />
        <Stats />
        <CareFeatures />
        <CookFeatures />
        <Moments />
        <Faq />
        <FinalCta />
      </main>
      {/* L-8 맨 아래. 휴대폰은 아래 고정 버튼 자리를 비운다 */}
      <footer className="bg-background-gray-50 pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0">
        <div className={`${container} flex flex-col gap-6 py-8 lg:h-50 lg:flex-row lg:items-start lg:justify-between lg:py-15`}>
          <div className="flex flex-col gap-3">
            <LogoHorizontal className="h-6 self-start lg:h-8" />
            <p className="text-body-2 text-font-gray-700">가족이 함께 보는 우리집 냉장고</p>
          </div>
          <div className="flex flex-col text-body-2 text-font-gray-700 lg:items-end">
            <p className="flex min-h-11 items-center gap-1 lg:min-h-8">
              이미 쓰고 있나요?
              <StartLink href="/login" className={textLink}>
                로그인
              </StartLink>
            </p>
            <Link href="/privacy" className="flex min-h-11 items-center underline-offset-2 hover:underline lg:min-h-8">
              개인정보 처리방침
            </Link>
          </div>
        </div>
      </footer>
      <BottomStart />
      <ScrollMotion />
    </div>
  );
}
