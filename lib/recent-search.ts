// 최근 검색어 (slices.md S18): 이 휴대폰(브라우저 저장소)에만 남긴다. 최근 것이 앞, 같은 말은 한 번만.
// 브라우저에서만 부른다 (useSyncExternalStore 로 읽는다).

const KEY = "fridge-mate:recent-search";
const MAX = 8; // [가정]
const EMPTY: string[] = [];

let cache: { raw: string | null; list: string[] } = { raw: null, list: EMPTY };
const listeners = new Set<() => void>();

export function subscribeRecentSearch(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function getRecentSearch(): string[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let list: string[] = EMPTY;
    try {
      const parsed: unknown = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) list = parsed.filter((v): v is string => typeof v === "string");
    } catch {
      // 읽을 수 없는 값이면 비어 있는 것으로 본다
    }
    cache = { raw, list };
  }
  return cache.list;
}

export const getServerRecentSearch = () => EMPTY;

export function addRecentSearch(query: string): void {
  const q = query.trim();
  if (!q) return;
  const next = [q, ...getRecentSearch().filter((v) => v !== q)].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
  for (const l of listeners) l();
}
