// 날짜 계산은 모두 한국 시간(Asia/Seoul) 기준이다. (decisions.md D9)
// 날짜는 "YYYY-MM-DD" 문자열로 다룬다.

const KST = "Asia/Seoul";

/** 한국 시간 기준 오늘 날짜 ("YYYY-MM-DD") */
export function todayKst(now: Date = new Date()): string {
  // en-CA 형식은 YYYY-MM-DD 로 나온다.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: KST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function parse(date: string): { y: number; m: number; d: number } {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

function format(y: number, m: number, d: number): string {
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const { y, m, d } = parse(date);
  return format(y, m, d + days);
}

/** 한 달 뒤. 1월 31일 → 2월 28/29일처럼 그 달의 마지막 날로 맞춘다. */
export function addMonths(date: string, months: number): string {
  const { y, m, d } = parse(date);
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return format(y, m + months, Math.min(d, lastDay));
}

/** 유통기한 빠른 선택 버튼 (decisions.md D6) */
export const QUICK_PICKS = [
  { key: "3d", label: "3일 뒤" },
  { key: "1w", label: "1주 뒤" },
  { key: "2w", label: "2주 뒤" },
  { key: "1m", label: "한 달 뒤" },
] as const;

export type QuickPickKey = (typeof QUICK_PICKS)[number]["key"];

export function quickPickDate(key: QuickPickKey, today: string): string {
  switch (key) {
    case "3d":
      return addDays(today, 3);
    case "1w":
      return addDays(today, 7);
    case "2w":
      return addDays(today, 14);
    case "1m":
      return addMonths(today, 1);
  }
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "12/19(토)" 형태 */
export function formatShort(date: string): string {
  const { y, m, d } = parse(date);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}/${d}(${weekday})`;
}

/** "12.22" 형태 (S-10 고른 재료 행) */
export function formatDot(date: string): string {
  const { m, d } = parse(date);
  return `${m}.${d}`;
}

/** "12월 7일" 형태 (S-17 "엄마가 12월 7일에 남김") */
export function formatKoreanDay(date: string): string {
  const { m, d } = parse(date);
  return `${m}월 ${d}일`;
}

/** from 부터 to 까지 며칠 남았나 (지났으면 음수) */
export function daysBetween(from: string, to: string): number {
  const a = parse(from);
  const b = parse(to);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86_400_000);
}

/** 남은 날 표시 (디자인 규칙 D-day label): "D-3" · "오늘까지" · "기한 지남" · "기한 없음" */
export function dDay(expiresOn: string | null, today: string): {
  text: string;
  tone: "relaxed" | "soon" | "expired" | "none";
} {
  if (!expiresOn) return { text: "기한 없음", tone: "none" };
  const left = daysBetween(today, expiresOn);
  if (left < 0) return { text: "기한 지남", tone: "expired" };
  if (left === 0) return { text: "오늘까지", tone: "soon" };
  return { text: `D-${left}`, tone: left <= 7 ? "soon" : "relaxed" };
}

/** 이번 주 일요일. 오늘이 일요일이면 오늘 (decisions.md D10) */
export function thisSunday(today: string): string {
  const { y, m, d } = parse(today);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = 일요일
  return addDays(today, weekday === 0 ? 0 : 7 - weekday);
}
