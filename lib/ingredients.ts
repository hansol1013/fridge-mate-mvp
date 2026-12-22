// 재료 고르기(S1-1) 그리드에 나오는 재료 (slices.md S1, decisions.md D7 2026-12-15)
// 재료 사전(docs/recipes.md "재료 사전")의 재료 + 우리 가구(또는 이 휴대폰)에서 전에 남긴 이름.
// 구분은 그리드를 거르는 데만 쓴다. 남길 때 구분은 다음 화면(S1-2)에서 정한다.
import type { Storage } from "./local-items";

export type GridIngredient = { name: string; storage: Storage };

/** docs/recipes.md 재료 사전의 재료. 구분은 [가정] 흔히 두는 곳 */
export const DICTIONARY: GridIngredient[] = [
  { name: "양파", storage: "신선" },
  { name: "대파", storage: "신선" },
  { name: "다진마늘", storage: "냉장" },
  { name: "감자", storage: "신선" },
  { name: "당근", storage: "신선" },
  { name: "애호박", storage: "신선" },
  { name: "양배추", storage: "신선" },
  { name: "청양고추", storage: "신선" },
  { name: "버섯", storage: "신선" },
  { name: "무", storage: "신선" },
  { name: "숙주", storage: "신선" },
  { name: "부추", storage: "신선" },
  { name: "두부", storage: "냉장" },
  { name: "계란", storage: "냉장" },
  { name: "김치", storage: "냉장" },
  { name: "어묵", storage: "냉장" },
  { name: "소시지", storage: "냉장" },
  { name: "떡", storage: "냉장" },
  { name: "돼지고기", storage: "냉동" },
  { name: "소고기", storage: "냉동" },
  { name: "닭고기", storage: "냉동" },
  { name: "오리고기", storage: "냉동" },
  { name: "춘장", storage: "소스" },
  { name: "카레가루", storage: "기타" },
  { name: "미역", storage: "기타" },
  { name: "당면", storage: "기타" },
  // 2026-12-20 사용자: 처음 본 사람 테스트에서 우유가 없어 검색해야 했다 → 자주 사는 재료 12개 추가 (구분은 [가정])
  { name: "우유", storage: "냉장" },
  { name: "요거트", storage: "냉장" },
  { name: "치즈", storage: "냉장" },
  { name: "버터", storage: "냉장" },
  { name: "햄", storage: "냉장" },
  { name: "만두", storage: "냉동" },
  { name: "새우", storage: "냉동" },
  { name: "콩나물", storage: "신선" },
  { name: "상추", storage: "신선" },
  { name: "브로콜리", storage: "신선" },
  { name: "토마토", storage: "신선" },
  { name: "사과", storage: "신선" },
];

/**
 * 재료 칸: 재료 사전을 늘 같은 순서로, 그 뒤에 전에 남긴 이름 중 사전에 없는 것. 같은 이름은 한 번만.
 * 2026-12-20 사용자: 전에 남긴 재료가 맨 앞으로 와 칸 위치가 바뀌는 것을 막는다 (최근 남긴 재료는 recentIngredients 줄로 따로)
 */
export function gridIngredients(previous: GridIngredient[]): GridIngredient[] {
  const seen = new Set<string>();
  const out: GridIngredient[] = [];
  for (const item of [...DICTIONARY, ...previous]) {
    const name = item.name.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, storage: item.storage });
  }
  return out;
}

/** "최근 남긴 재료" 줄: 전에 남긴 이름(최근 순) 앞에서 몇 개 */
export function recentIngredients(previous: GridIngredient[], max = 8): GridIngredient[] {
  const seen = new Set<string>();
  const out: GridIngredient[] = [];
  for (const item of previous) {
    const name = item.name.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({ name, storage: item.storage });
    if (out.length >= max) break;
  }
  return out;
}

const CHOSUNG = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";

/** 한글 글자를 초성으로 ("두부" → "ㄷㅂ"). 한글이 아니면 그대로 */
export function toChosung(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0) - 0xac00;
    out += code >= 0 && code < 11172 ? CHOSUNG[Math.floor(code / 588)] : ch;
  }
  return out;
}

/** 아직 글자가 되지 않은 자음·모음만 쳤는지 ("ㄷㅂ") */
export const isJamoOnly = (text: string) => /^[ㄱ-ㅎㅏ-ㅣ\s]+$/.test(text);

/** 검색어가 이름에 들어 있거나, 초성으로 맞으면 true ("ㄷㅂ" → 두부) */
export function matchesQuery(name: string, query: string): boolean {
  const q = query.replace(/\s/g, "");
  if (!q) return true;
  const n = name.replace(/\s/g, "");
  if (n.includes(q)) return true;
  // 초성만 쳤을 때만 초성으로 찾는다 ("두"가 "대파"에 맞지 않게)
  if (![...q].every((ch) => CHOSUNG.includes(ch))) return false;
  return toChosung(n).includes(q);
}
