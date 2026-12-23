import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SwNavigate } from "./sw-navigate";

export const metadata: Metadata = {
  title: "프리지메이트",
  description: "냉장고 재료를 관리하고 버리지 않고 챙겨 먹게 돕는 서비스",
};

// 화면을 기기 끝까지 쓰고, 둥근 모서리·홈 막대를 피할 여백(env(safe-area-inset-*))을 받는다.
// 이 설정이 없으면 그 값이 늘 0이라 홈 화면 앱의 하단 탭과 버튼이 아이폰 아래 모서리에 붙는다.
export const viewport: Viewport = { viewportFit: "cover" };

// 글꼴: 디자인 시스템의 Pretendard. 버전을 고정해 공개 글꼴 서버(jsDelivr)에서 불러온다.
// dynamic-subset: 화면에 쓰인 글자 묶음만 내려받는다.
const PRETENDARD_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

// 아이콘: Material Symbols Rounded (Apache 2.0, 무료). Google Fonts 에서 불러온다.
// 굵기 400, 채움 0~1 만 받는다. block: 글꼴이 오기 전 아이콘 이름 글자가 보이지 않게 한다.
const ICON_CSS =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0..1,0&display=block";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href={PRETENDARD_CSS} precedence="default" />
        <link rel="stylesheet" href={ICON_CSS} precedence="default" />
        {/* S5-1 환영: 그리기 전에 두 가지를 표시한다 (welcome-splash.tsx)
            splash-seen: 이번에 이미 봤으면 숨김
            may-first: 메이 소개부터 볼 사람(소개를 안 봤고 로그인 쿠키도 없음)이면 로고 대신 불 꺼진 화면으로 기다림 */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var d=document.documentElement.dataset;if(sessionStorage.getItem("fridge-mate:splash-seen"))d.splashSeen="1";if(localStorage.getItem("fridge-mate:may-intro-seen")!=="1"&&!/(^|; )sb-[^=]*-auth-token([.]\\d+)?=/.test(document.cookie))d.mayFirst="1"}catch(e){}',
          }}
        />
      </head>
      <body className="flex min-h-full flex-col pt-[env(safe-area-inset-top)]">
        <SwNavigate />
        {/* 시계·배터리 자리. 스크롤한 글자가 그 뒤로 비치지 않게 막는다 (여백이 없는 기기에서는 높이 0) */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-background-gray-0 md:bg-background-gray-100"
        />
        {/* 휴대폰: 흰 화면 가득, 페이지가 스크롤된다
            768px(breakpoint-medium) 이상: 회색 바탕 가운데에 위아래 꽉 찬 흰 앱 영역(양옆 그림자).
            바깥 페이지는 스크롤되지 않고 앱 영역 안에서만 스크롤된다(스크롤 막대는 숨김) */}
        <div className="flex min-h-[calc(100vh-env(safe-area-inset-top))] w-full flex-1 flex-col bg-background-gray-0 md:h-[calc(100dvh-env(safe-area-inset-top))] md:min-h-0 md:flex-none md:overflow-hidden md:bg-background-gray-100">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col bg-background-gray-0 md:min-h-0 md:overflow-y-auto md:shadow-level-2 md:[scrollbar-width:none]">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
