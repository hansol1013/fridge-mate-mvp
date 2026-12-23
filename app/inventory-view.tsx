"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { type ClearAction, clearItem, clearedText, undoClearItem } from "./clear-item";
import { ItemSheet } from "./item-sheet";
import { deleteServerItems } from "./item-actions";
import { Toast, useToast } from "./toast";
import { itemIcon } from "@/lib/item-emoji";
import {
  type StorageFilter,
  type ViewItem,
  byStorage,
  groupItems,
  sortByExpiry,
} from "@/lib/inventory";
import { STORAGES, removeItems } from "@/lib/local-items";
import {
  getSelectMode,
  getServerSelectMode,
  setSelectAvailable,
  setSelecting,
  subscribeSelectMode,
  togglePicked,
} from "@/lib/select-mode";
import { Chip } from "./chip";
import { ConfirmModal, DDay, EmptyState, Icon, SectionHeader } from "./components";
import { badge, button, errorText, ingredientCard } from "./ui";

const FILTERS: StorageFilter[] = ["전체", ...STORAGES];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

// 냉장고(홈) 화면: "곧 기한이 끝나요 N개" 띠 → 냉장고에 있어요 (decisions.md D12 2026-12-19, slices.md S2·S3)
// 휴대폰 재료(로그인 전)와 서버 재료(로그인 후)가 같은 화면을 쓴다.
// 모양: Figma S2 (기한 띠 + 구분 칩 + 2열 재료 카드)
export function InventoryView({
  items,
  today,
  server = false,
}: {
  items: ViewItem[];
  today: string;
  // 로그인 뒤: 시트의 버튼이 서버에 저장한다. 로그인 전: 이 휴대폰에 저장한다 (S13)
  server?: boolean;
}) {
  const [filter, setFilter] = useState<StorageFilter>("전체");
  // 재료 카드를 누르면 재료 시트(S13)가 열린다 (S13: 고치기 화면으로 바로 가던 S12 임시 동작을 바꿈)
  const [openKey, setOpenKey] = useState<string | null>(null);
  // 다른 화면으로 가서 이 화면이 숨겨지면 재료 시트를 닫은 것으로 한다. 돌아왔을 때 시트가 다시 뜨지 않게
  useEffect(() => () => setOpenKey(null), []);
  // 방금 다 썼어요·버렸어요로 뺀 재료. 서버 목록이 새로 올 때까지 바로 숨긴다
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useToast<ToastState>();
  const closeToast = useCallback(() => setToast(null), [setToast]);

  const visible = items.filter((item) => !hidden.has(item.key));
  const { soon, fridge } = groupItems(visible, today);

  // 고르기 모드 (S23): 헤더의 [고르기]/[취소]와 같은 값을 본다
  const mode = useSyncExternalStore(subscribeSelectMode, getSelectMode, getServerSelectMode);
  const hasItems = fridge.length > 0;
  useEffect(() => {
    setSelectAvailable(hasItems);
  }, [hasItems]);
  // 다른 화면으로 가면 고르기 모드를 끝낸다
  useEffect(() => () => setSelectAvailable(false), []);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const picked = mode.on ? fridge.filter((item) => mode.picked.includes(item.key)) : [];

  // 고른 재료 지우기: 로그인 뒤는 서버(S12처럼 기록 남김), 로그인 전은 이 휴대폰에서
  async function deletePicked() {
    const keys = picked.map((item) => item.key);
    if (keys.length === 0) return;
    setDeleting(true);
    setDeleteFailed(false);
    let count: number | null = null;
    try {
      if (server) count = await deleteServerItems(keys);
      else {
        removeItems(keys);
        count = keys.length;
      }
    } catch {
      count = null;
    }
    setDeleting(false);
    if (count === null) {
      setDeleteFailed(true);
      return;
    }
    setHidden((prev) => new Set([...prev, ...keys]));
    setConfirming(false);
    setSelecting(false);
    setToast({ text: `재료 ${keys.length}개를 지웠어요` });
  }
  const openItem = openKey ? visible.find((item) => item.key === openKey) : undefined;

  function hide(key: string, on: boolean) {
    setHidden((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  // 시트 버튼 → 저장 → 토스트 (실패하면 "저장하지 못했어요 · 다시 시도", 07 Toast)
  async function run(item: ViewItem, action: ClearAction) {
    hide(item.key, true);
    if (await clearItem(item.key, action, server)) {
      setToast({
        text: clearedText(item, action, server),
        actionLabel: "되돌리기",
        onAction: async () => {
          hide(item.key, false);
          if (!(await undoClearItem(item.key, action, server))) setToast({ text: "되돌리지 못했어요" });
        },
      });
    } else {
      hide(item.key, false);
      setToast({ text: "저장하지 못했어요", actionLabel: "다시 시도", onAction: () => run(item, action) });
    }
  }
  const total = fridge.length;

  // ① 재료 없음 (Figma S2 빈 화면: 캐릭터 기본)
  if (total === 0) {
    return (
      <>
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
      {toast && <InventoryToast key={toast.id} toast={toast} onClose={closeToast} />}
      </>
    );
  }

  // 구분 칩은 카드에만 적용한다. 띠는 구분과 상관없이 늘 맨 위에 있다 (지킬2).
  const shown = sortByExpiry(byStorage(fridge, filter));
  const countOf = (f: StorageFilter) => byStorage(fridge, f).length;

  return (
    <div className="flex flex-col gap-6">
      {/* 고르는 동안은 띠를 흐리게 하고 누를 수 없게 한다. 숨기면 카드가 위로 올라와 첫 누름이 빗나간다
          (2026-12-20, 처음 본 사람 테스트. 예전: Figma S23 고르는 중은 숨김) */}
      {soon.length > 0 && (
        <div aria-hidden={mode.on || undefined} inert={mode.on || undefined} className={mode.on ? "opacity-40" : undefined}>
          <SoonBanner count={soon.length} />
        </div>
      )}

      <section className="flex flex-col gap-3">
        <SectionHeader title="냉장고에 있어요" count={fridge.length} />
        <span data-testid="item-count" className="sr-only">
          남긴 재료 {total}개
        </span>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f} {countOf(f)}
            </Chip>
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
                  </span>
                </>
              );
              if (mode.on) {
                // 고르기 모드: 누르면 고르거나 뺀다 (오른쪽 위 동그라미, 고르면 파란 테두리)
                const on = mode.picked.includes(item.key);
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      data-testid="pick-card"
                      onClick={() => togglePicked(item.key)}
                      aria-pressed={on}
                      aria-label={`${item.name} 고르기`}
                      className={`${ingredientCard} relative h-full w-full text-left active:bg-background-gray-100 ${
                        on ? "border-primary-800 ring-1 ring-primary-800" : ""
                      } ${focusRing}`}
                    >
                      <SelectMark on={on} />
                      {body}
                    </button>
                  </li>
                );
              }
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => setOpenKey(item.key)}
                    aria-haspopup="dialog"
                    aria-label={`${item.name} 자세히`}
                    className={`${ingredientCard} h-full w-full text-left active:bg-background-gray-100 ${focusRing}`}
                  >
                    {body}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {mode.on && (
        // 하단 탭 자리를 덮는 "N개 지우기" (Figma S23 고르는 중)
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md bg-background-gray-0 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-level-1">
          <button
            type="button"
            data-testid="delete-picked"
            disabled={picked.length === 0}
            onClick={() => {
              setDeleteFailed(false);
              setConfirming(true);
            }}
            className={button("danger", "md", "w-full")}
          >
            {picked.length > 0 ? `${picked.length}개 지우기` : "지울 재료를 골라 주세요"}
          </button>
        </div>
      )}

      {confirming && picked.length > 0 && (
        // Figma S23 지우기 확인 145:2803 [가정 문구]
        <ConfirmModal
          testId="delete-picked-confirm"
          title={`재료 ${picked.length}개를 지울까요?`}
          description="고른 재료를 냉장고에서 지워요. 지우면 되돌릴 수 없어요."
        >
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={deleting}
            className={button("secondary", "md", "flex-1")}
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => void deletePicked()}
            disabled={deleting}
            className={button("danger", "md", "flex-1")}
          >
            {deleting ? "지우는 중…" : "지우기"}
          </button>
          {deleteFailed && <p className={`basis-full ${errorText}`}>지우지 못했어요. 다시 해 주세요.</p>}
        </ConfirmModal>
      )}

      {openItem && (
        <ItemSheet
          item={openItem}
          today={today}
          guest={!server}
          onClose={() => setOpenKey(null)}
          onAction={(action) => void run(openItem, action)}
        />
      )}
      {toast && <InventoryToast key={toast.id} toast={toast} onClose={closeToast} />}
    </div>
  );
}

type ToastState = { text: string; actionLabel?: string; onAction?: () => unknown };

function InventoryToast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  return (
    <Toast
      text={toast.text}
      actionLabel={toast.actionLabel}
      onAction={toast.onAction ? () => void toast.onAction?.() : undefined}
      onClose={onClose}
    />
  );
}

/** 고름 표시 (Figma Select mark 145:2622): 안 고름 = 흰 동그라미, 고름 = 파란 동그라미 + 체크 */
function SelectMark({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full ${
        on ? "bg-primary-800 text-font-w-gray-0" : "border-[1.5px] border-border-gray-300 bg-background-gray-0"
      }`}
    >
      {on && <Icon name="check" size={20} />}
    </span>
  );
}

/** 곧 기한이 끝나요 띠 (Figma Review banner): 누르면 S3. 좁은 화면에서도 잘리지 않게 두 줄로 둔다 */
function SoonBanner({ count }: { count: number }) {
  return (
    <Link
      href="/decide"
      data-testid="decide-banner"
      className={`flex min-h-14 items-center gap-2 rounded-12 bg-background-gray-50 px-4 py-3 active:bg-background-gray-100 ${focusRing}`}
    >
      {/* 2026-12-19 사용자: 눈에 덜 띄게 회색으로 (파란 띠 → 회색 띠) */}
      <Icon name="notifications" size={20} className="text-icon-gray-600" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-label-l font-semibold text-font-gray-900">곧 기한이 끝나요 {count}개</span>
        <span className="text-body-2 text-font-gray-700">유통기한 7일 안 남았어요</span>
      </span>
      <Icon name="chevron_right" size={20} className="text-icon-gray-600" />
    </Link>
  );
}

// 재료 그림 (Figma 재료 60종). 그림이 없는 재료는 이모지.
function ItemIcon({ name, storage }: { name: string; storage: string }) {
  const icon = itemIcon(name, storage);
  if (!icon.src) return <>{icon.emoji}</>;
  // 첫 화면 카드 그림이 늦게 뜨지 않게 바로 불러온다 (2026-12-20, 처음 본 사람 테스트)
  return <Image src={icon.src} alt="" width={40} height={40} loading="eager" className="h-10 w-10 object-contain" />;
}
