import type { ViewItem } from "@/lib/inventory";
import { object } from "@/lib/korean";
import { discardItem, restoreItem, markItemUsedUp } from "@/lib/local-items";
import {
  discardServerItem,
  markUsedUpServerItem,
  undoDiscardServerItem,
  undoUsedUpServerItem,
} from "./item-actions";

// 재료 치우기: [다 썼어요] [버렸어요] (slices.md S3·S13, decisions.md D11 2026-12-19)
// 냉장고(S2)와 곧 기한이 끝나요(S3)가 같이 쓴다. 로그인 전에는 이 휴대폰, 로그인 뒤에는 서버에 저장한다.

export type ClearAction = "used_up" | "discard";

/** 치운다. 실패하면 false */
export async function clearItem(key: string, action: ClearAction, server: boolean): Promise<boolean> {
  try {
    if (server) return await (action === "used_up" ? markUsedUpServerItem(key) : discardServerItem(key));
    if (action === "used_up") markItemUsedUp(key);
    else discardItem(key);
    return true;
  } catch {
    // 네트워크 오류나 저장소 오류도 실패로 보여 준다
    return false;
  }
}

/** 치운 것을 되돌린다. 실패하면 false */
export async function undoClearItem(key: string, action: ClearAction, server: boolean): Promise<boolean> {
  try {
    if (server) return await (action === "used_up" ? undoUsedUpServerItem(key) : undoDiscardServerItem(key));
    restoreItem(key);
    return true;
  } catch {
    return false;
  }
}

/** 토스트 문구. 살 것은 로그인 뒤에만 있다 */
export function clearedText(item: ViewItem, action: ClearAction, server: boolean): string {
  if (action === "discard") return `${object(item.name)} 버렸어요`;
  return server ? "살 것에 담았어요" : "다 썼어요. 로그인한 뒤부터 살 것에 담겨요";
}
