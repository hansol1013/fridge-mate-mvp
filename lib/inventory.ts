// 재고 목록의 거르기·정렬 규칙 (decisions.md D12, slices.md S2·S3)
// 로그인 전(브라우저)과 로그인 후(서버) 모두 같은 규칙을 쓴다.

import { addDays } from "./dates";
import type { Storage } from "./local-items";

export type InventoryItem = {
  name: string;
  storage: Storage;
  /** "YYYY-MM-DD", null 이면 기한 없음 */
  expires_on: string | null;
  created_at: string;
  /** 버린 시각 */
  done_at: string | null;
  /** 다 쓴 시각. 서버 재료는 다 쓴 것을 아예 불러오지 않아 없다 */
  used_up_at?: string | null;
};

/** 화면에 그리는 재료. key 는 브라우저 재료면 local_id, 서버 재료면 id */
export type ViewItem = InventoryItem & {
  key: string;
  /** 남긴 사람 이름 (로그인 뒤). 로그인 전에는 없음 */
  createdByName?: string | null;
};

export type StorageFilter = "전체" | Storage;

/** 유통기한 며칠 전부터 "곧 기한이 끝나요"로 올리나 (decisions.md D9) */
export const SOON_DAYS_BEFORE = 7;

/** 냉장고에 있는 재료: 버리지도 다 쓰지도 않았다. 예전 "이번 주에 쓰기" 기록(decision)은 보지 않는다 */
export function inFridge(item: InventoryItem): boolean {
  return item.done_at === null && !item.used_up_at;
}

/** 곧 기한이 끝남: 냉장고에 있고, 유통기한이 있고, 오늘(한국 날짜) ≥ 유통기한 − 7일 (지난 재료 포함) */
export function endsSoon(item: InventoryItem, today: string): boolean {
  return inFridge(item) && item.expires_on !== null && today >= addDays(item.expires_on, -SOON_DAYS_BEFORE);
}

export function isExpired(item: InventoryItem, today: string): boolean {
  return item.expires_on !== null && today > item.expires_on;
}

/** 홈(S2)과 곧 기한이 끝나요(S3)에 나누는 규칙 (decisions.md D12 2026-12-19) */
export function groupItems<T extends InventoryItem>(items: T[], today: string) {
  return {
    /** 곧 기한이 끝나요 (띠의 개수, S3 목록). 유통기한 빠른 순 */
    soon: sortByExpiry(items.filter((item) => endsSoon(item, today))),
    /** 냉장고에 있어요: 치우지 않은 모든 재료 (곧 기한이 끝나는 재료 포함) */
    fridge: items.filter(inFridge),
  };
}

export function byStorage<T extends InventoryItem>(items: T[], filter: StorageFilter): T[] {
  return filter === "전체" ? items : items.filter((item) => item.storage === filter);
}

/** 유통기한 빠른 순, 기한 없음은 맨 아래. 같으면 먼저 남긴 순. */
export function sortByExpiry<T extends InventoryItem>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.expires_on !== b.expires_on) {
      if (a.expires_on === null) return 1;
      if (b.expires_on === null) return -1;
      return a.expires_on < b.expires_on ? -1 : 1;
    }
    return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
  });
}
