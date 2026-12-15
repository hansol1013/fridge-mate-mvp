"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { itemIcon } from "@/lib/item-emoji";
import {
  type StorageFilter,
  type ViewItem,
  byStorage,
  groupItems,
  sortByExpiry,
} from "@/lib/inventory";
import { STORAGES } from "@/lib/local-items";
import { DDay, EmptyState, Icon, SectionHeader } from "./components";
import { badge, button, chip, ingredientCard } from "./ui";

const FILTERS: StorageFilter[] = ["전체", ...STORAGES];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

// 냉장고(홈) 화면: "결정할 재료 N개" 띠 → 냉장고에 있어요 (decisions.md D12 2026-12-15, slices.md S2·S3)
// 휴대폰 재료(로그인 전)와 서버 재료(로그인 후)가 같은 화면을 쓴다.
// 모양: Figma S-05 (결정할 재료 띠 + 구분 칩 + 2열 재료 카드)
export function InventoryView({
  items,
  today,
  editable = false,
}: {
  items: ViewItem[];
  today: string;
  // 로그인 뒤에만: 재료 카드를 누르면 고치기 화면 (S12)
  editable?: boolean;
}) {
  const [filter, setFilter] = useState<StorageFilter>("전체");

  const { decide, fridge } = groupItems(items, today);
  const total = fridge.length;

  // ① 재료 없음 (Figma S-05 빈 화면: 캐릭터 기본)
  if (total === 0) {
    return (
      <EmptyState
        testId="empty"
        face="default"
        title="아직 남긴 재료가 없어요"
        description="장 본 재료를 남겨 두면 기한을 알려드려요"
        action={
          <Link href="/items/new" className={button("tonal", "md")}>
            재료 남기기
          </Link>
        }
      />
    );
  }

  // 구분 칩은 카드에만 적용한다. 띠는 구분과 상관없이 늘 맨 위에 있다 (지킬2).
  const shown = sortByExpiry(byStorage(fridge, filter));
  const countOf = (f: StorageFilter) => byStorage(fridge, f).length;

  return (
    <div className="flex flex-col gap-6">
      {decide.length > 0 && <DecideBanner count={decide.length} />}

      <section className="flex flex-col gap-3">
        <SectionHeader title="냉장고에 있어요" count={fridge.length} />
        <span data-testid="item-count" className="sr-only">
          남긴 재료 {total}개
        </span>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={chip(filter === f)}
            >
              {f} {countOf(f)}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          // ③ 고른 구분에 재료 없음
          <p data-testid="filter-empty" className="py-6 text-center text-body-2 text-font-gray-700">
            {filter === "전체" ? "여기에 남은 재료가 없어요" : `${filter}에 남긴 재료가 없어요`}
          </p>
        ) : (
          // ② 재료 있음: 2열 카드
          <ul data-testid="fridge-list" className="grid grid-cols-2 gap-2">
            {shown.map((item) => {
              const body = (
                <>
                  <span
                    aria-hidden
                    className="flex h-12 w-12 items-center justify-center rounded-12 bg-background-gray-50 text-tutie-1"
                  >
                    <ItemIcon name={item.name} storage={item.storage} />
                  </span>
                  <span className="truncate text-label-l font-semibold text-font-gray-900">{item.name}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={badge}>{item.storage}</span>
                    <DDay expiresOn={item.expires_on} today={today} />
                    {item.decision === "use" && <span className={useTag}>쓰기</span>}
                    {item.decision === "discard" && <span className={badge}>버리기</span>}
                  </span>
                </>
              );
              return (
                <li key={item.key}>
                  {editable ? (
                    <Link
                      href={`/items/${item.key}/edit`}
                      aria-label={`${item.name} 고치기`}
                      className={`${ingredientCard} h-full active:bg-background-gray-100 ${focusRing}`}
                    >
                      {body}
                    </Link>
                  ) : (
                    <div className={`${ingredientCard} h-full`}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

/** "쓰기"로 정한 재료 꼬리표 (Figma S-05 카드) */
const useTag =
  "inline-flex items-center rounded-4 bg-primary-50 px-[6px] py-[2px] text-caption-1 font-medium text-primary-800";

/** 결정할 재료 띠 (Figma Review banner): 누르면 결정할 재료(S-17) */
function DecideBanner({ count }: { count: number }) {
  return (
    <Link
      href="/decide"
      data-testid="decide-banner"
      className={`flex min-h-14 items-center gap-2 rounded-12 bg-primary-50 px-4 py-3 active:bg-primary-100 ${focusRing}`}
    >
      <Icon name="notifications" size={20} className="text-primary-700" />
      <span className="text-label-l font-semibold text-primary-800">결정할 재료 {count}개</span>
      <span className="ml-auto text-body-2 text-primary-800">유통기한 7일 안 남았어요</span>
      <Icon name="chevron_right" size={20} className="text-primary-800" />
    </Link>
  );
}

// 재료 그림 (Figma 재료 20종). 그림이 없는 재료는 이모지.
function ItemIcon({ name, storage }: { name: string; storage: string }) {
  const icon = itemIcon(name, storage);
  if (!icon.src) return <>{icon.emoji}</>;
  return <Image src={icon.src} alt="" width={40} height={40} className="h-10 w-10 object-contain" />;
}
