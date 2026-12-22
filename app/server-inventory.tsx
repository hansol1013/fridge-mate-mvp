import type { ViewItem } from "@/lib/inventory";
import { InventoryView } from "./inventory-view";

// 로그인 뒤 목록 (slices.md S7). 카드를 누르면 재료 시트 (S13).
// 치우기(다 썼어요·버렸어요)는 재료 시트와 곧 기한이 끝나요 화면(/decide, S3)에서 한다.
export function ServerInventory({ items, today }: { items: ViewItem[]; today: string }) {
  return <InventoryView items={items} today={today} server />;
}
