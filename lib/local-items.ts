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
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
  localStorage.setItem(LAST_STORAGE_KEY, item.storage);
  return item;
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
