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
  decision: "use" | "discard" | null;
  /** "이번 주에 쓰기"로 정한 주의 일요일 */
  use_by: string | null;
  done_at: string | null;
};

/** 화면에 그리는 재료. key 는 브라우저 재료면 local_id, 서버 재료면 id */
export type ViewItem = InventoryItem & {
  key: string;
  /** 쓰기·버리기를 정한 사람 이름 (로그인 뒤, S7). 로그인 전에는 없음 */
  decidedByName?: string | null;
  /** 남긴 사람 이름 (로그인 뒤). 로그인 전에는 없음 */
  createdByName?: string | null;
  /** 쓰기·버리기를 정한 시각 (재료 시트 "엄마가 정함 · 12월 15일", S13) */
  decided_at?: string | null;
};

export type StorageFilter = "전체" | Storage;

/** 유통기한 며칠 전부터 "결정할 재료"로 올리나 (decisions.md D9) */
export const DECIDE_DAYS_BEFORE = 7;

/** 결정 필요: 유통기한이 있고, 오늘(한국 날짜) ≥ 유통기한 − 7일이고, 아직 안 정했고, 안 끝낸 재료 */
export function needsDecision(item: InventoryItem, today: string): boolean {
  return (
    item.done_at === null &&
    item.decision === null &&
    item.expires_on !== null &&
    today >= addDays(item.expires_on, -DECIDE_DAYS_BEFORE)
  );
}

export function isExpired(item: InventoryItem, today: string): boolean {
  return item.expires_on !== null && today > item.expires_on;
}

/**
 * 홈(S-05)과 결정할 재료(S-17)에 나누는 규칙 (decisions.md D12 2026-12-15).
 * 끝낸 재료(버리기로 정한 재료 포함)는 어디에도 없다.
 */
export function groupItems<T extends InventoryItem>(items: T[], today: string) {
  const active = items.filter((item) => item.done_at === null);
  return {
    /** 결정할 재료 (띠의 개수, S-17 목록). 유통기한 빠른 순 */
    decide: sortByExpiry(active.filter((item) => needsDecision(item, today))),
    /** 냉장고에 있어요: 끝내지 않은 모든 재료 (결정할 재료·쓰기로 정한 재료 포함) */
    fridge: active,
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
