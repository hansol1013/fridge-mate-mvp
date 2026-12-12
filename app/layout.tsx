import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "냉장고 메이트",
  description: "냉장고 재료를 관리하고 버리지 않고 챙겨 먹게 돕는 서비스",
};

// 글꼴: 디자인 시스템의 Pretendard. 버전을 고정해 공개 글꼴 서버(jsDelivr)에서 불러온다.
// dynamic-subset: 화면에 쓰인 글자 묶음만 내려받는다.
const PRETENDARD_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link rel="stylesheet" href={PRETENDARD_CSS} precedence="default" />
      </head>
      <body className="flex min-h-full flex-col">
        {/* 휴대폰: 흰 화면 가득, 페이지가 스크롤된다
            768px(breakpoint-medium) 이상: 회색 바탕 가운데에 위아래 꽉 찬 흰 앱 영역(양옆 그림자).
            바깥 페이지는 스크롤되지 않고 앱 영역 안에서만 스크롤된다(스크롤 막대는 숨김) */}
        <div className="flex min-h-screen w-full flex-1 flex-col bg-background-gray-0 md:h-dvh md:min-h-0 md:flex-none md:overflow-hidden md:bg-background-gray-100">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col bg-background-gray-0 md:min-h-0 md:overflow-y-auto md:shadow-level-2 md:[scrollbar-width:none]">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
