// 공통 부품 모양 (디자인 시스템 토큰만 쓴다. globals.css 참고)
// 버튼·링크·칩 등이 같은 모양을 쓰도록 클래스 묶음을 한 곳에 둔다.
// 서버 화면과 브라우저 화면 모두에서 쓸 수 있게 함수만 둔다.

export const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

type ButtonKind = "primary" | "tonal" | "secondary" | "danger" | "dangerOutline";
type ButtonSize = "md" | "sm";

const BUTTON_KIND: Record<ButtonKind, string> = {
  // 1순위(화면에 하나): 한 단계 진한 파랑(primary-800). 흰 글자가 잘 읽힌다.
  primary: "bg-primary-800 text-font-w-gray-0 hover:bg-primary-900 active:bg-primary-900",
  // 2순위: 연한 파랑 바탕 + 파랑 글자 (primary-50 위 primary-800, 약 4.7:1)
  tonal: "bg-primary-50 text-primary-800 hover:bg-primary-100 active:bg-primary-100 active:text-primary-900",
  // 보조: 흰 바탕 + 회색 테두리
  secondary:
    "border border-border-gray-300 bg-background-gray-0 text-font-gray-900 hover:bg-background-gray-50 active:bg-background-gray-100",
  // 위험: 지우기 등
  danger: "bg-system-red text-font-w-gray-0 hover:opacity-90",
  // 위험(처음 누르는 단계): 흰 바탕 + 빨간 테두리·글자
  dangerOutline:
    "border border-system-red bg-background-gray-0 text-system-red hover:bg-background-gray-50 active:bg-background-gray-100",
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  md: "h-12 px-4 text-label-l", // 48px
  sm: "h-9 px-3 text-label-m", // 36px
};

/** 버튼·버튼 모양 링크 */
export function button(kind: ButtonKind = "primary", size: ButtonSize = "md", extra = "") {
  return [
    "inline-flex items-center justify-center gap-2 rounded-8 font-semibold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-40",
    focusRing,
    BUTTON_KIND[kind],
    BUTTON_SIZE[size],
    extra,
  ].join(" ");
}

/** 글자 링크 */
export const textLink = `text-primary-800 underline underline-offset-2 hover:text-primary-900 ${focusRing}`;

/** 예전 둥근 칩: 랜딩(/intro) 휴대폰 그림에만 남아 있다. 랜딩을 다시 만들 때 없앤다. 앱 화면은 app/chip.tsx 의 Chip 을 쓴다 */
export function chip(selected: boolean) {
  return [
    "h-9 shrink-0 rounded-20 border px-3 text-label-m whitespace-nowrap transition-colors",
    focusRing,
    selected
      ? "border-gray-900 bg-gray-900 font-semibold text-font-w-gray-0"
      : "border-border-gray-200 bg-background-gray-0 font-medium text-font-gray-700 hover:bg-background-gray-50 active:bg-background-gray-100",
  ].join(" ");
}

/** 칩 모양 (Figma Chip single, 2026-12-23 사용자): 알약 모양, 고르면 진한 테두리·연회색 바탕. 높이 40. 화면에서는 app/chip.tsx 의 Chip 을 쓴다 */
export function chipSingle(selected: boolean) {
  return [
    "inline-flex h-10 shrink-0 items-center gap-1 rounded-24 border px-4 text-label-m font-medium text-font-gray-900 whitespace-nowrap transition-colors",
    focusRing,
    selected
      ? "border-border-gray-900 bg-background-gray-50 active:bg-background-gray-100"
      : "border-border-gray-300 bg-background-gray-0 hover:bg-background-gray-50 active:bg-background-gray-100",
  ].join(" ");
}

/** 뱃지: 보관 구분(냉장·냉동·신선·소스·기타) 같은 짧은 꼬리표 */
export const badge =
  "inline-flex items-center rounded-4 bg-background-gray-100 px-[6px] py-[2px] text-caption-1 font-medium text-font-gray-700";

/** 목록 상자 */
export const card = "rounded-12 border border-border-gray-200 bg-background-gray-0";

/** 재료 카드 (Figma Ingredient card): 라운드 lg, 얇은 테두리, 안쪽 16 */
export const ingredientCard =
  "flex flex-col gap-2 rounded-16 border border-border-gray-100 bg-background-gray-0 p-4 text-left";

/** 목록 행 (Item row / Action row): 최소 56 */
export const listRow = "flex min-h-[50px] items-center justify-between gap-3 py-3";

/** 화면 맨 아래 작은 글자 링크 (우리 집). 누르는 곳은 높이 44 */
export const footLink = `inline-flex min-h-11 items-center rounded-4 text-body-2 text-font-gray-700 ${focusRing}`;

/** 섹션 제목 */
export const sectionTitle = "text-tutie-3 font-semibold text-font-gray-900";

type NoticeTone = "info" | "success" | "warning" | "error";

const NOTICE_TONE: Record<NoticeTone, string> = {
  info: "bg-primary-50 text-font-gray-900",
  success: "border border-border-gray-200 bg-background-gray-50 text-font-gray-900",
  warning: "bg-gray-50 text-font-gray-900",
  error: "border border-system-red bg-background-gray-0 text-font-gray-900",
};

/** 알림 상자 (색만으로 전달하지 않도록 앞에 표시 글자를 함께 쓴다: noticeMark) */
export function notice(tone: NoticeTone, extra = "") {
  return `flex items-center gap-2 rounded-8 px-3 py-2 text-body-2 ${NOTICE_TONE[tone]} ${extra}`;
}

const MARK_TONE: Record<NoticeTone, string> = {
  info: "bg-system-blue text-font-w-gray-0",
  success: "bg-system-green text-font-w-gray-0",
  warning: "bg-system-yellow text-font-gray-900",
  error: "bg-system-red text-font-w-gray-0",
};

/** 알림 앞 동그란 표시 (i, ✓, !, !) */
export function noticeMark(tone: NoticeTone) {
  return `inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-20 text-caption-1 font-semibold ${MARK_TONE[tone]}`;
}

export const NOTICE_SYMBOL: Record<NoticeTone, string> = {
  info: "i",
  success: "✓",
  warning: "!",
  error: "!",
};

/** 화면 틀: 헤더(PageHeader) + 몸통(PageBody) + 아래 고정 영역이 세로로 쌓인다 */
export const pageMain = "flex w-full flex-1 flex-col";

/** 화면 제목 */
export const pageTitle = "text-tutie-1 font-semibold text-font-gray-900";

/** 입력칸 이름 */
export const fieldLabel = "text-label-l font-semibold text-font-gray-900";

/** 입력칸 */
export const input = [
  "h-12 rounded-8 border border-border-gray-300 bg-background-gray-0 px-3 text-body-1 text-font-gray-900",
  "placeholder:text-font-gray-400 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-100",
].join(" ");

/** 입력 오류 문구 (빨강 + 문구로 뜻을 전한다) */
export const errorText = "text-body-2 text-system-red";

/** 보조 설명 문구 */
export const helperText = "text-body-2 text-font-gray-700";

/** 하단 탭 항목 (Figma Tab item 6:64): 높이 72, 위아래 12, 아이콘 24 ↔ 글 4, 글 label-s(500).
 *  선택: 파란 아이콘(채움) + 파란 글 */
export function tabItem(active: boolean) {
  return [
    "flex h-tab-bar flex-1 flex-col items-center gap-1 py-3 text-label-s font-medium",
    focusRing,
    active ? "text-primary-800" : "text-font-gray-700 active:bg-background-gray-50",
  ].join(" ");
}
