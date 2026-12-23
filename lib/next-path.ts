import { ADD_RECEIPT_PATH } from "./receipt-handoff";

// 로그인 뒤 돌아올 주소. 초대 주소 모양(S9)과 영수증 창 주소(S24)만 받는다.
// 다른 사이트나 엉뚱한 주소로 보내는 데 쓰이지 않게 막는다.
const INVITE_PATH_RE = /^\/invite\/[A-Za-z0-9_-]{32,128}$/;

export function safeNextPath(value: unknown): string | null {
  return typeof value === "string" && (INVITE_PATH_RE.test(value) || value === ADD_RECEIPT_PATH) ? value : null;
}
