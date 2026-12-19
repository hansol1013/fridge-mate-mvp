// 냉장고 화면의 "고르기 모드" (S23). 헤더의 [고르기]/[취소]와 재료 목록이 같은 값을 본다.
// 브라우저 안에서만 쓰는 작은 저장소 (useSyncExternalStore 로 읽는다).

export type SelectMode = {
  /** 고르는 중인지 */
  on: boolean;
  /** 냉장고에 재료가 있어 [고르기]를 보여 줄지 */
  available: boolean;
  /** 고른 재료 key */
  picked: readonly string[];
};

const OFF: SelectMode = { on: false, available: false, picked: [] };
let state: SelectMode = OFF;
const listeners = new Set<() => void>();

function emit(next: SelectMode) {
  state = next;
  for (const l of listeners) l();
}

export function subscribeSelectMode(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export const getSelectMode = () => state;
export const getServerSelectMode = () => OFF;

/** 고르기 시작/끝. 시작하거나 끝내면 고른 것은 비운다 */
export function setSelecting(on: boolean) {
  const next = on && state.available;
  if (next === state.on && state.picked.length === 0) return;
  emit({ ...state, on: next, picked: [] });
}

/** 재료가 있는지 (없으면 고르기 모드도 끝난다) */
export function setSelectAvailable(available: boolean) {
  if (available === state.available) return;
  emit(available ? { ...state, available } : { on: false, available, picked: [] });
}

/** 카드 하나 고르기/빼기 */
export function togglePicked(key: string) {
  if (!state.on) return;
  const picked = state.picked.includes(key) ? state.picked.filter((k) => k !== key) : [...state.picked, key];
  emit({ ...state, picked });
}
