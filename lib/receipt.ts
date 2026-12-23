// 영수증에서 읽은 물건 (slices.md S24, docs/06 S24-3).
// 가격·가게 이름은 담지 않는다. 개수는 보여 주기만 하고 저장하지 않는다.
import { DICTIONARY } from "./ingredients";
import type { Storage } from "./local-items";

/** food 만 미리 골라 둔다. 나머지는 "빼 둔 것"에 접어 둔다 (2026-12-23 사용자) */
export type ReceiptKind = "food" | "snack" | "noodle" | "alcohol" | "nonfood";

export type ReceiptItem = {
  /** 영수증에 적힌 이름 */
  text: string;
  /** 짧은 재료 이름. 잘렸거나 흐려서 알 수 없으면 null (짐작해서 넣지 않는다) */
  name: string | null;
  kind: ReceiptKind;
  storage: Storage;
  count: number;
};

/** 읽은 가격의 합과 영수증 합계: 같음 / 다름 / 합계가 안 보임 */
export type ReceiptTotal = "match" | "mismatch" | "unseen";

export type Receipt = { items: ReceiptItem[]; total: ReceiptTotal };

/** 사진 여러 장을 읽어 하나로 합친 것 */
export type ReceiptRead = Receipt & {
  /** 넣은 사진 수 */
  photos: number;
  /** 그중 읽지 못한 수 */
  missed: number;
  /** 못 읽은 사진이 모두 오늘 읽을 수 있는 장수를 넘긴 것이다 */
  overDay: boolean;
};

/** 읽은 영수증의 물건을 한 목록으로 잇는다. 합계는 모두 맞을 때만 맞는 것으로 본다 */
export function joinReceipts(receipts: Receipt[]): Receipt {
  return {
    items: receipts.flatMap((r) => r.items),
    total: receipts.find((r) => r.total !== "match")?.total ?? "match",
  };
}

/** 한 번에 남길 수 있는 재료 수 (app/item-actions.ts 의 저장 한도와 같다) */
export const RECEIPT_MAX = 50;

/** 이름을 고치면 재료 목록에 적힌 구분을 쓴다. 목록에 없으면 영수증에서 정한 구분 그대로 */
export function storageForName(name: string, fallback: Storage): Storage {
  return DICTIONARY.find((d) => d.name === name)?.storage ?? fallback;
}

/** 화면을 만들 때 보는 예시 (Figma S24-3 과 같은 물건). 개발용 주소에서만 쓴다 */
export const SAMPLE_RECEIPT: Receipt = {
  total: "mismatch",
  items: [
    { text: "국산 옥수수로 만든", name: null, kind: "food", storage: "기타", count: 1 },
    { text: "저지방 우유 900ml", name: "우유", kind: "food", storage: "냉장", count: 2 },
    { text: "국산콩 두부 300g", name: "두부", kind: "food", storage: "냉장", count: 1 },
    { text: "무항생제 대란 10구", name: "계란", kind: "food", storage: "냉장", count: 1 },
    { text: "흙대파 1단", name: "대파", kind: "food", storage: "신선", count: 1 },
    { text: "고기 왕만두 1kg", name: "만두", kind: "food", storage: "냉동", count: 1 },
    { text: "감자칩 오리지널 60g", name: "감자칩", kind: "snack", storage: "기타", count: 1 },
    { text: "얼큰한 라면 5개입", name: "라면", kind: "noodle", storage: "기타", count: 1 },
    { text: "캔맥주 500ml", name: "맥주", kind: "alcohol", storage: "냉장", count: 4 },
    { text: "종이 쇼핑백", name: "쇼핑백", kind: "nonfood", storage: "기타", count: 1 },
  ],
};
