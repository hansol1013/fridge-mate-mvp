// 유통기한 선택: 빠른 선택 / 기한 없음 / 달력 (decisions.md D6)
// 브라우저(로그인 전)와 서버(로그인 후, S7)가 같은 계산을 쓴다.
import { type QuickPickKey, QUICK_PICKS, quickPickDate } from "./dates";

export type Expiry =
  | { kind: "quick"; key: QuickPickKey }
  | { kind: "none" }
  | { kind: "date"; value: string };

/** 유통기한 날짜("YYYY-MM-DD"). 기한 없음이면 null. today 는 한국 날짜 */
export function resolveExpiry(expiry: Expiry, today: string): string | null {
  if (expiry.kind === "none") return null;
  if (expiry.kind === "date") return expiry.value;
  return quickPickDate(expiry.key, today);
}

/** 서버로 들어온 값이 올바른 선택인지 확인한다 */
export function parseExpiry(value: unknown): Expiry | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (v.kind === "none") return { kind: "none" };
  if (v.kind === "date" && typeof v.value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.value)) {
    return { kind: "date", value: v.value };
  }
  if (v.kind === "quick" && QUICK_PICKS.some((p) => p.key === v.key)) {
    return { kind: "quick", key: v.key as QuickPickKey };
  }
  return null;
}
