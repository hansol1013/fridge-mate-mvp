// 재료별 보통 기한 (slices.md S22). 값은 docs/11_default-expiry.md 표와 같다 (2026-12-23 사용자 확인).
// 앱이 처음에 채워 주는 값일 뿐이다. 표를 고치면 여기도 함께 고친다.
import type { Expiry } from "./expiry";
import type { Storage } from "./local-items";

// [보통 칸(냉장·신선·소스·기타), 냉동 칸]. 남긴 날부터 며칠. null 은 값이 없음
const USUAL_DAYS = new Map<string, [number, number | null]>([
  ["양파", [30, 300]],
  ["대파", [7, 90]],
  ["다진마늘", [7, 90]],
  ["감자", [30, 300]],
  ["당근", [14, 300]],
  ["애호박", [4, 300]],
  ["양배추", [7, 300]],
  ["청양고추", [7, 90]],
  ["버섯", [5, 90]],
  ["무", [14, 90]],
  ["숙주", [3, null]],
  ["부추", [3, 90]],
  ["두부", [7, 90]],
  ["계란", [21, null]],
  ["김치", [30, null]],
  ["어묵", [7, 90]],
  ["소시지", [7, 30]],
  ["떡", [3, 90]],
  ["돼지고기", [3, 120]],
  ["소고기", [3, 120]],
  ["닭고기", [3, 270]],
  ["오리고기", [3, 270]],
  ["춘장", [90, null]],
  ["카레가루", [365, null]],
  ["미역", [365, null]],
  ["당면", [365, null]],
  ["우유", [7, 90]],
  ["요거트", [7, 30]],
  ["치즈", [21, null]],
  ["버터", [30, 180]],
  ["햄", [3, 30]],
  ["만두", [3, 90]],
  ["새우", [3, 90]],
  ["콩나물", [3, null]],
  ["상추", [3, null]],
  ["브로콜리", [3, 300]],
  ["토마토", [7, 60]],
  ["사과", [28, 240]],
]);

// 같은 재료의 다른 이름 (docs/recipes.md 재료 사전)
const SAME_NAME: Record<string, string> = { 달걀: "계란" };

/** 표에 없는 재료는 7일 뒤 */
const FALLBACK: Expiry = { kind: "quick", key: "1w" };

export function usualExpiry(name: string, storage: Storage): Expiry {
  const key = name.trim();
  const days = USUAL_DAYS.get(SAME_NAME[key] ?? key)?.[storage === "냉동" ? 1 : 0];
  return days ? { kind: "days", days } : FALLBACK;
}
