import type { ViewItem } from "@/lib/inventory";
import { InventoryView } from "./inventory-view";

// 로그인 뒤 목록 (slices.md S7). 카드를 누르면 고치기 화면 (S12).
// 쓰기/버리기는 결정할 재료 화면(/decide, S-17)에서 정한다.
export function ServerInventory({ items, today }: { items: ViewItem[]; today: string }) {
  return <InventoryView items={items} today={today} editable />;
}
