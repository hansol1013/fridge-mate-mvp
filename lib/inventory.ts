// 재고 목록의 거르기·정렬 규칙 (decisions.md D12 3번 묶음, slices.md S2)
// 로그인 전(브라우저)과 로그인 후(서버, S7) 모두 같은 규칙을 쓴다.

import type { Storage } from "./local-items";

export type InventoryItem = {
  name: string;
  storage: Storage;
  /** "YYYY-MM-DD", null 이면 기한 없음 */
  expires_on: string | null;
  created_at: string;
  done_at: string | null;
};

export type StorageFilter = "전체" | Storage;

/** "냉장고에 있어요": 끝내지 않은 재료. S3 이후 결정 필요·할 일 재료는 이 규칙에 조건이 더해진다. */
export function inFridge<T extends InventoryItem>(items: T[]): T[] {
  return items.filter((item) => item.done_at === null);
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
