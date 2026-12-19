// 로그인 전 재료 저장소: 이 휴대폰의 브라우저 저장소(localStorage)에만 저장한다.
// (decisions.md D1, slices.md S1)
// 저장하는 코드는 이 파일에만 둔다. 로그인 뒤 서버 저장(S7)으로 바꿀 때 여기만 바꾸면 된다.
// 브라우저에서만 불러야 한다 ("use client" 컴포넌트 안에서).

export const STORAGES = ["냉장", "냉동", "신선", "소스", "기타"] as const;
export type Storage = (typeof STORAGES)[number];

export type LocalItem = {
  local_id: string;
  name: string;
  storage: Storage;
  /** 유통기한 "YYYY-MM-DD". null 이면 "기한 없음" */
  expires_on: string | null;
  created_at: string;
  // S3·S4에서 쓰는 칸 (지금은 비어 있음)
  decision: "use" | "discard" | null;
  decided_at: string | null;
  use_by: string | null;
  done_at: string | null;
};

const ITEMS_KEY = "fridge-mate:items";
const LAST_STORAGE_KEY = "fridge-mate:last_storage";

function isStorage(value: unknown): value is Storage {
  return typeof value === "string" && (STORAGES as readonly string[]).includes(value);
}

export function readItems(): LocalItem[] {
  try {
    const raw = localStorage.getItem(ITEMS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalItem[]) : [];
  } catch {
    return [];
  }
}

// ---- 화면이 저장소 변화를 따라가게 하는 부분 (S2) ----
// Cache Components 에서는 다른 화면으로 갔다 와도 이전 화면이 그대로 남아 있다(Activity).
// 그래서 화면은 useSyncExternalStore 로 저장소를 구독하고, 저장할 때마다 알림을 보낸다.

const CHANGE_EVENT = "fridge-mate:items-changed";
const EMPTY: LocalItem[] = [];
let cachedRaw: string | null = null;
let cachedItems: LocalItem[] = EMPTY;

/** 같은 내용이면 같은 배열을 돌려준다 (useSyncExternalStore 규칙) */
export function getItemsSnapshot(): LocalItem[] {
  const raw = localStorage.getItem(ITEMS_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = raw ? readItems() : EMPTY;
  }
  return cachedItems;
}

export function getServerItemsSnapshot(): LocalItem[] {
  return EMPTY;
}

export function subscribeItems(onChange: () => void): () => void {
  // 같은 탭에서 저장했을 때(CHANGE_EVENT)와 다른 탭에서 저장했을 때(storage) 모두 반영
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function writeItems(items: LocalItem[]) {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function addItem(input: {
  name: string;
  storage: Storage;
  expires_on: string | null;
}): LocalItem {
  const item: LocalItem = {
    local_id: crypto.randomUUID(),
    name: input.name.trim(),
    storage: input.storage,
    expires_on: input.expires_on,
    created_at: new Date().toISOString(),
    decision: null,
    decided_at: null,
    use_by: null,
    done_at: null,
  };
  const items = readItems();
  items.push(item);
  writeItems(items);
  localStorage.setItem(LAST_STORAGE_KEY, item.storage);
  return item;
}

/** 여러 재료를 한 번에 남긴다 (S1-2 "N개 남기기"). 마지막 구분은 한 번에 정한 구분 */
export function addItems(
  inputs: { name: string; storage: Storage; expires_on: string | null }[],
  lastStorage: Storage,
): LocalItem[] {
  const now = new Date().toISOString();
  const added: LocalItem[] = inputs.map((input) => ({
    local_id: crypto.randomUUID(),
    name: input.name.trim(),
    storage: input.storage,
    expires_on: input.expires_on,
    created_at: now,
    decision: null,
    decided_at: null,
    use_by: null,
    done_at: null,
  }));
  writeItems([...readItems(), ...added]);
  localStorage.setItem(LAST_STORAGE_KEY, lastStorage);
  return added;
}

/** 방금 남긴 재료 되돌리기 (토스트 "되돌리기") */
export function removeItems(localIds: string[]): void {
  const ids = new Set(localIds);
  writeItems(readItems().filter((item) => !ids.has(item.local_id)));
}

/**
 * "이번 주에 쓰기" / "버리기"를 정한다 (S3, decisions.md D10·D11 2026-12-15).
 * 정하면 끝: 버리기는 끝낸 시각도 함께 적어 냉장고에서 빠진다(기록은 남김).
 * 유통기한은 바꾸지 않는다. useBy 는 "쓰기"일 때 이번 주 일요일.
 */
export function decideItem(
  localId: string,
  decision: "use" | "discard",
  useBy: string | null,
): void {
  const now = new Date().toISOString();
  const items = readItems().map((item) =>
    item.local_id === localId
      ? {
          ...item,
          decision,
          decided_at: now,
          use_by: decision === "use" ? useBy : null,
          done_at: decision === "discard" ? now : null,
        }
      : item,
  );
  writeItems(items);
}

/** 정한 것 되돌리기 (토스트 "되돌리기"): 정하기 전으로 */
export function undecideItem(localId: string): void {
  const items = readItems().map((item) =>
    item.local_id === localId
      ? { ...item, decision: null, decided_at: null, use_by: null, done_at: null }
      : item,
  );
  writeItems(items);
}

/** 서버(내 가구)로 옮긴 뒤 휴대폰 재료를 비운다 (S6). 마지막으로 고른 구분은 남긴다. */
export function clearItems(): void {
  localStorage.removeItem(ITEMS_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** 마지막으로 고른 보관 구분. 처음이면 "냉장" */
export function readLastStorage(): Storage {
  try {
    const value = localStorage.getItem(LAST_STORAGE_KEY);
    return isStorage(value) ? value : "냉장";
  } catch {
    return "냉장";
  }
}
