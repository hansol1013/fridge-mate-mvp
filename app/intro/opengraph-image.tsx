import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// 랜딩(/intro) 링크를 공유할 때 보이는 미리보기 이미지 (1200×630).
// 글꼴은 앱과 같은 Pretendard(공개 글꼴, OFL)를 앱이 쓰는 같은 글꼴 서버에서 받는다. 색은 디자인 토큰 값.
export const alt = "프리지메이트 — 가족이 함께 보는 우리집 냉장고";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FONT_BASE = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static";

export default async function Image() {
  const [bold, regular, mascot] = await Promise.all([
    fetch(`${FONT_BASE}/Pretendard-Bold.otf`).then((r) => r.arrayBuffer()),
    fetch(`${FONT_BASE}/Pretendard-Regular.otf`).then((r) => r.arrayBuffer()),
    readFile(join(process.cwd(), "public/may/default.png"), "base64"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 40,
          padding: "0 72px",
          background: "#f7f7fb", // background-gray-50 · 글자 font-gray-900 #17171a · font-gray-700 #47474a
          fontFamily: "Pretendard",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${mascot}`} width={320} height={320} alt="" />
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 36, color: "#325fec", fontWeight: 700 }}>프리지메이트</div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 80, color: "#17171a", fontWeight: 700, lineHeight: 1.3 }}>
            <span>가족이 함께 보는</span>
            <span>우리집 냉장고</span>
          </div>
          <div style={{ fontSize: 34, color: "#47474a", fontWeight: 400, maxWidth: 720, lineHeight: 1.46 }}>
            장 본 재료를 목록에 적어 두면, 냉장고를 열지 않아도 가족이 같은 목록을 봐요
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Pretendard", data: bold, style: "normal", weight: 700 },
        { name: "Pretendard", data: regular, style: "normal", weight: 400 },
      ],
    },
  );
}
