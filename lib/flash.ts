// 다른 화면으로 넘어가며 보여 줄 토스트 한 줄 (예: S1-2 저장 → S2 "3개 남겼어요 · 되돌리기").
// 이 탭의 sessionStorage 에 잠깐 두었다가 다음 화면에서 한 번 보여 주고 지운다.
// 브라우저에서만 부른다.

export type Flash = {
  text: string;
  /** 되돌리기: 방금 남긴 재료 (로그인 전은 local_id, 로그인 뒤는 서버 id) */
  undo?:
    | { kind: "local" | "server"; ids: string[] }
    /** 산 재료 남기기 (S19): 새 재료를 지우고 살 것을 다시 연다 */
    | { kind: "bought"; ids: string[]; shoppingIds: string[] }
    /** 검색에서 살 것에 담기 (S18) */
    | { kind: "search"; id: string };
};

const KEY = "fridge-mate:flash";

export function setFlash(flash: Flash): void {
  sessionStorage.setItem(KEY, JSON.stringify(flash));
}

/** 지우지 않고 읽기 */
export function peekFlash(): Flash | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Flash) : null;
  } catch {
    return null;
  }
}

export function clearFlash(): void {
  sessionStorage.removeItem(KEY);
}
