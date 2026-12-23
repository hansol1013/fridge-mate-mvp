import Image from "next/image";
import { itemIcon } from "@/lib/item-emoji";
import type { Storage } from "@/lib/local-items";
import { Icon } from "./components";

const STORAGE_ICON: Record<Storage, string> = {
  냉장: "kitchen",
  냉동: "ac_unit",
  신선: "nutrition",
  소스: "water_bottle",
  기타: "category",
};

/** 목록 행 앞의 재료 그림 44 (S1-2 고른 재료 · S19 살 것). 그림이 없는 재료는 구분 아이콘 */
export function IngredientThumb({ name, storage }: { name: string; storage: Storage }) {
  const { src } = itemIcon(name, storage);
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-8 bg-background-gray-50 text-icon-gray-600">
      {src ? (
        <Image src={src} alt="" width={32} height={32} loading="eager" className="h-8 w-8 object-contain" />
      ) : (
        <Icon name={STORAGE_ICON[storage]} />
      )}
    </span>
  );
}
