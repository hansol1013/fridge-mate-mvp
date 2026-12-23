import "server-only";

// 영수증 기능(slices.md S24)을 보여 줄지. 개인정보 처리방침을 고치기 전(④)에는 실제 사이트에서 닫아 둔다.
// 닫혀 있으면 [+]는 예전처럼 바로 재료 고르기(S1-1)로 가고, 사진도 받지 않는다.
export function receiptOpen(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.RECEIPT_OPEN === "1";
}
