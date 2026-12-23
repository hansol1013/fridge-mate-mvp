import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "../components";
import { button } from "../ui";
import { AddMockup, DecideMockup, DoneMockup, HeroDevices } from "./phone-mockup";

// 처음 들어오는 사람을 위한 랜딩 (2026-12-20 사용자). 냉장고(/)와 따로 /intro 에 둔다.
// 로그인 없이 보이고, 개인정보는 받지 않는다. [시작하기] → 재료 고르기(/items/new)
// 핵심 기능 순서는 PRD 핵심 흐름 1→2→3 (slices.md "MVP 필수를 고른 기준")
// 문구는 [가정]. 목업은 지금 앱 화면을 따른다 (사용자: S3·S13 다시 만들면 랜딩도 고친다)

const TITLE = "프리지메이트 — 가족이 함께 보는 냉장고";
const DESCRIPTION =
  "장 본 재료를 유통기한과 함께 남겨 두면, 냉장고를 열지 않아도 가족 모두 같은 목록에서 보고 기한이 다가온 재료부터 챙겨요.";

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

const FEATURES = [
  {
    who: "식재료 관리자",
    title: "장 본 재료, 한 번에 남겨요",
    lines: ["재료를 여러 개 고르고 구분과 유통기한을 한 번에 정해요.", "이름·구분·유통기한, 세 가지면 끝이에요."],
    Mockup: AddMockup,
  },
  {
    who: "식재료 관리자",
    title: "기한이 다가온 재료부터 챙겨요",
    lines: ["유통기한이 7일 안 남은 재료를 맨 위에 모아 보여 줘요.", "다 쓰거나 버렸으면 그 자리에서 누르면 끝이에요."],
    Mockup: DecideMockup,
  },
  {
    who: "가끔 요리하는 가족",
    title: "다 쓴 재료는 살 것으로",
    lines: ["가족 모두 같은 냉장고 목록을 봐요.", "요리하고 '다 썼어요'를 누르면 살 것에 담겨요."],
    Mockup: DoneMockup,
  },
];

const startButton = button("primary", "md", "w-full px-8 sm:w-auto");
/** 첫 화면 [시작하기]: PC에서 한 단계 크게 (랜딩 예외, 2026-12-20) */
const heroStartButton = button("primary", "md", "w-full px-8 sm:w-auto md:h-14 md:px-10 md:text-tutie-3");

export default function IntroPage() {
  return (
    // 앱 화면(가운데 좁은 칸)과 달리 화면 전체를 쓴다. 랜딩 예외: 07_design-rules.md "랜딩 예외"
    <div className="fixed inset-0 z-40 overflow-x-hidden overflow-y-auto bg-background-gray-0 break-keep">
      <main className="flex w-full flex-col">
        {/* 첫 화면 (참고: 사용자가 고른 그림, 2026-12-20): 흰 바탕에 연한 파랑 빛이 넓게 번지는 배경(Copilot Money 첫 화면) ·
            PC는 글 왼쪽 · 휴대폰+큰 캐릭터 오른쪽, 휴대폰은 위아래 · 아래에 내려 보라는 표시 */}
        <section className="relative overflow-hidden bg-background-gray-0">
          {/* 배경 빛 (사용자 요청: 빛 번짐 금지의 예외). 그림이라 화면 읽기에서 뺀다 */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -top-1/4 -left-1/4 h-[90%] w-[70%] rounded-full bg-radial from-primary-50 to-transparent to-70%" />
            <div className="absolute top-1/4 -right-1/4 h-[100%] w-[75%] rounded-full bg-radial from-primary-100/80 to-transparent to-70%" />
            <div className="absolute -bottom-1/3 left-1/6 h-[80%] w-[60%] rounded-full bg-radial from-primary-100/70 to-transparent to-70%" />
          </div>
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-[calc(56px+env(safe-area-inset-top))] md:min-h-[100svh] md:grid-cols-[1fr_1fr] md:gap-8 md:px-8 md:pt-0">
            <div className="flex flex-col items-start gap-5 md:py-24">
              <p className="text-tutie-2 font-semibold text-primary-800">함께 사는 가족을 위한 냉장고 메모</p>
              <h1 className="text-heading-2 font-bold text-font-gray-900 md:text-heading-1 lg:text-hero">
                프리지메이트
                <br />
                가족이 함께 보는 냉장고
              </h1>
              <p className="max-w-md text-body-1 text-font-gray-700 md:max-w-none md:text-tutie-1 md:font-normal">
                장 본 재료를 유통기한과 함께 남겨 두면,<br className="hidden md:block" /> 냉장고를 열지 않아도 가족 모두 같은 목록에서 봐요.
              </p>
              <div className="mt-3 flex w-full flex-col items-start gap-2">
                <Link href="/items/new" data-testid="intro-start" className={heroStartButton}>
                  시작하기
                </Link>
                <span className="text-body-2 text-font-gray-700">로그인 없이 바로 써 볼 수 있어요</span>
              </div>
            </div>

            {/* 휴대폰 폭: 폰 위쪽만 보이게 잘라 첫 화면이 길어지지 않게 */}
            <div className="relative max-h-[340px] overflow-hidden md:max-h-none md:overflow-visible md:py-12">
              <HeroDevices />
            </div>
          </div>

          {/* 아래로 내려 보라는 표시 (PC만, 참고 그림의 SCROLL + 마우스 모양) */}
          <div
            aria-hidden="true"
            className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-font-gray-700 md:flex"
          >
            <span className="text-label-s font-semibold tracking-[0.3em]">SCROLL</span>
            <span className="flex h-9 w-6 justify-center rounded-full border-2 border-current pt-1.5">
              <span className="h-2 w-0.5 rounded-full bg-current motion-safe:animate-wheel" />
            </span>
          </div>
        </section>

        {/* 핵심 기능 3개 (참고: Copilot Money 기능 카드): 같은 크기의 연한 회색 카드 · 글 왼쪽 · 폰 오른쪽(카드 아래 끝에 걸쳐 잘림) */}
        <div className="flex w-full flex-col gap-6 px-4 pt-8 md:gap-8 md:px-8">
          {FEATURES.map(({ who, title, lines, Mockup }, i) => (
            <section
              key={title}
              aria-labelledby={`feature-${i}`}
              className="mx-auto grid w-full max-w-6xl items-end gap-10 overflow-hidden rounded-24 bg-background-gray-50 px-6 pt-10 md:grid-cols-2 md:gap-8 md:px-14 md:pt-16"
            >
              <div className="flex flex-col gap-4 md:self-center md:pb-16">
                <span className="w-fit rounded-8 bg-background-gray-0/70 px-3 py-1 text-label-m font-semibold text-font-gray-700">
                  {who}
                </span>
                <h2 id={`feature-${i}`} className="text-tutie-1 font-bold text-font-gray-900 md:text-heading-3">
                  {title}
                </h2>
                <p className="text-body-1 text-font-gray-700 md:text-tutie-3 md:font-normal">
                  {lines[0]}
                  <br />
                  {lines[1]}
                </p>
              </div>
              <Mockup />
            </section>
          ))}
        </div>

        {/* 맨 아래 */}
        <section className="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 px-4 py-20 text-center md:py-28">
          <Mascot size={96} />
          <h2 className="text-tutie-1 font-bold text-font-gray-900 md:text-heading-3">오늘 장 본 재료부터 남겨 볼까요?</h2>
          <Link href="/items/new" data-testid="intro-start-bottom" className={startButton}>
            시작하기
          </Link>
          <span className="text-body-2 text-font-gray-700">로그인 없이 바로 써 볼 수 있어요</span>
        </section>
      </main>
    </div>
  );
}
