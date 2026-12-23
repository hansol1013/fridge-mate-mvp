"use client";

import { useEffect, useRef, useState } from "react";
import type { Storage } from "@/lib/local-items";
import { usePhoneBack } from "@/lib/phone-back";
import { RECEIPT_MAX, type Receipt, type ReceiptItem, type ReceiptRead, type ReceiptKind, storageForName } from "@/lib/receipt";
import { BottomCta, ConfirmModal, Icon, SectionHeader } from "../../components";
import { IngredientThumb } from "../../ingredient-thumb";
import { button, card, fieldLabel, focusRing, helperText, input, notice } from "../../ui";

// S24-3 읽은 재료 확인하기 (Figma 314:3441 · 이름 고치는 중 316:4145, slices.md S24).
// 여기서는 고르고 이름을 고치기만 한다. 저장은 다음 화면(S1-2)의 "N개 남기기"에서 한다.

type Section = "check" | "keep" | "out";
type Row = ReceiptItem & { id: number; section: Section; on: boolean };
type Named = { name: string; storage: Storage };

const OUT_ICON: Record<ReceiptKind, string> = {
  food: "receipt_long",
  snack: "cookie",
  noodle: "ramen_dining",
  alcohol: "sports_bar",
  nonfood: "shopping_bag",
};

const TOTAL_NOTICE = {
  match: null,
  mismatch: "영수증 합계와 달라요. 빠진 재료가 있는지 봐 주세요",
  unseen: "영수증이 잘렸을 수 있어요. 빠진 재료가 있는지 봐 주세요",
};

const focusInside = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700";

/** 제목 아래 알림. 못 읽은 사진이 있으면 그것부터 알린다 */
function noticeFor(receipt: Receipt | ReceiptRead): string | null {
  if (!("photos" in receipt) || receipt.photos === 1) return TOTAL_NOTICE[receipt.total];
  const { photos, missed, overDay, total } = receipt;
  if (missed > 0) {
    return overDay
      ? `오늘 읽을 수 있는 5장을 넘어 ${missed}장은 읽지 못했어요. 빠진 재료는 직접 남겨 주세요`
      : `사진 ${photos}장 가운데 ${missed}장은 읽지 못했어요. 빠진 재료가 있는지 봐 주세요`;
  }
  // 긴 영수증을 나눠 찍으면 사진마다 합계가 맞지 않는 것이 보통이라 합계 이야기는 하지 않는다
  return total === "match" ? null : "여러 장을 합쳤어요. 빠진 재료가 있는지 봐 주세요";
}

/** 이름이 같은 물건은 한 줄로 묶고 개수를 더한다 (docs/15 R6). 이름을 모르는 물건은 묶지 않는다 */
function merge(items: ReceiptItem[]): ReceiptItem[] {
  const out: ReceiptItem[] = [];
  for (const item of items) {
    const same = item.name ? out.find((o) => o.name === item.name && o.kind === item.kind) : undefined;
    if (!same) {
      out.push({ ...item });
      continue;
    }
    same.count += item.count;
    if (!same.text.split(", ").includes(item.text)) same.text += `, ${item.text}`;
  }
  return out;
}

function toRows(items: ReceiptItem[]): Row[] {
  return merge(items).map((item, id) => {
    const section: Section = item.kind !== "food" ? "out" : item.name ? "keep" : "check";
    return { ...item, id, section, on: section === "keep" };
  });
}

/** 고른 재료. 이름이 같으면 하나로 합친다 */
function chosen(rows: Row[]): Named[] {
  const out = new Map<string, Named>();
  for (const r of rows) {
    if (r.on && r.name && !out.has(r.name)) out.set(r.name, { name: r.name, storage: r.storage });
  }
  return [...out.values()];
}

/** 적은 이름을 그 줄에 넣고 고른 것으로 바꾼다. 빈칸이거나 이름이 그대로면 바꾸지 않는다(풀어 둔 체크도 그대로) */
function rename(rows: Row[], id: number | null, typed: string): Row[] {
  const name = typed.trim();
  if (id === null || !name) return rows;
  return rows.map((r) =>
    r.id === id && r.name !== name ? { ...r, name, on: true, storage: storageForName(name, r.storage) } : r,
  );
}

export function ReceiptStep({
  receipt,
  onLeave,
  onNext,
}: {
  receipt: Receipt | ReceiptRead;
  onLeave: () => void;
  onNext: (items: Named[]) => void;
}) {
  const [rows, setRows] = useState(() => toRows(receipt.items));
  const [editing, setEditing] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [leaving, setLeaving] = useState(false);
  // 휴대폰의 뒤로 가기: 나갈지 먼저 묻고, 묻는 중이면 계속 확인하기
  usePhoneBack(leaving ? "receipt-leave" : "receipt-check", () => setLeaving(!leaving));

  // 읽기가 끝나 이 화면이 나온 것을 화면 읽기에 알린다
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, []);

  const found = rows.filter((r) => r.section !== "out").length;
  const [outOpen, setOutOpen] = useState(found === 0);
  // 적는 중인 이름도 고른 것으로 센다. 적다가 바로 다음을 눌러도 남는다
  const picked = chosen(rename(rows, editing, typed));
  const tooMany = picked.length > RECEIPT_MAX;

  function edit(row: Row) {
    // 다른 줄을 고치던 중이면 적은 이름을 먼저 넣는다
    setRows(rename(rows, editing, typed));
    setEditing(row.id);
    setTyped(row.name ?? "");
  }
  // 줄이 바뀌거나 옮겨져도 키보드 초점이 그 줄에 남게 한다
  const focusRow = (id: number) =>
    requestAnimationFrame(() => document.getElementById(`receipt-row-${id}`)?.focus({ preventScroll: true }));
  function closeEditor(id: number) {
    setEditing(null);
    setTyped("");
    focusRow(id);
  }
  function toggle(row: Row) {
    if (!row.name) return edit(row);
    setRows(
      rows.map((r) => (r.id === row.id ? { ...r, on: !r.on, section: r.section === "out" ? "keep" : r.section } : r)),
    );
    if (row.section === "out") focusRow(row.id);
  }

  const line = (row: Row) =>
    editing === row.id ? (
      <li key={row.id}>
        <form
          data-testid="name-editor"
          className="flex flex-col gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!typed.trim()) return;
            setRows(rename(rows, row.id, typed));
            closeEditor(row.id);
          }}
        >
          <label className="flex flex-col gap-2">
            <span className={fieldLabel}>재료 이름</span>
            <input
              autoFocus
              value={typed}
              maxLength={50}
              enterKeyHint="done"
              onChange={(e) => setTyped(e.target.value)}
              className={`${input} w-full`}
            />
          </label>
          <p className={`${helperText} [overflow-wrap:anywhere]`}>영수증에 적힌 이름: {row.text}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => closeEditor(row.id)} className={button("secondary", "md", "flex-1")}>
              취소
            </button>
            <button type="submit" disabled={!typed.trim()} className={button("tonal", "md", "flex-1")}>
              이름 저장
            </button>
          </div>
        </form>
      </li>
    ) : (
      <li key={row.id} className="flex min-h-16 items-stretch pr-3">
        <button
          type="button"
          id={`receipt-row-${row.id}`}
          role="checkbox"
          aria-checked={row.on}
          onClick={() => toggle(row)}
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-8 py-2 pl-3 text-left ${focusInside}`}
        >
          <span
            aria-hidden
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-4 border-2 ${
              row.on ? "border-primary-800 bg-primary-800 text-font-w-gray-0" : "border-border-gray-300 bg-background-gray-0"
            }`}
          >
            {row.on && <Icon name="check" size={20} />}
          </span>
          {row.name && row.section !== "out" ? (
            <IngredientThumb name={row.name} storage={row.storage} />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-8 bg-background-gray-50 text-icon-gray-600">
              <Icon name={OUT_ICON[row.kind]} />
            </span>
          )}
          <span className="ml-1 flex min-w-0 flex-1 flex-col">
            <span className="line-clamp-2 text-body-1 font-semibold break-keep text-font-gray-900 [overflow-wrap:anywhere]">
              {row.name ?? row.text}
            </span>
            <span className="text-body-2 text-font-gray-700 [overflow-wrap:anywhere]">
              {row.name
                ? [row.text, row.count > 1 && `${row.count}개`, row.kind === "nonfood" && "식품이 아니에요"]
                    .filter(Boolean)
                    .join(" · ")
                : "이름을 적어야 남겨요"}
            </span>
          </span>
        </button>
        {row.section !== "out" && (
          <button
            type="button"
            aria-label={row.name ? `${row.name} 이름 고치기` : `${row.text} 이름 적기`}
            onClick={() => edit(row)}
            // 보이는 높이는 36, 누르는 곳은 위아래로 넓혀 44
            className={button("secondary", "sm", "relative ml-2 shrink-0 self-center after:absolute after:-inset-[5px] after:content-['']")}
          >
            {row.name ? "고치기" : "이름 적기"}
          </button>
        )}
      </li>
    );

  const group = (section: Section) => rows.filter((r) => r.section === section);
  const list = (section: Section) => (
    <ul data-testid={`receipt-${section}`} className={`${card} divide-y divide-border-gray-100 overflow-hidden`}>
      {group(section).map(line)}
    </ul>
  );
  const total = noticeFor(receipt);
  const outCount = group("out").length;

  return (
    <>
    {/* 나갈지 묻는 동안에는 뒤를 만지지 못하게 한다 */}
    <div inert={leaving} className="flex flex-1 flex-col">
      <header className="flex h-header shrink-0 items-center gap-1 px-4">
        <button
          type="button"
          aria-label="뒤로"
          onClick={() => setLeaving(true)}
          className={`-ml-3 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
        >
          <Icon name="arrow_back_ios_new" />
        </button>
        <h1
          ref={title}
          tabIndex={-1}
          className="min-w-0 flex-1 truncate text-tutie-3 font-semibold text-font-gray-900 focus:outline-none"
        >
          {found > 0 ? `재료 ${found}개를 찾았어요` : "남길 재료가 없어요"}
        </h1>
      </header>

      <div className="flex flex-col gap-6 px-4 pt-2 pb-8">
        {total && (
          <p data-testid="receipt-total" className={notice("warning")}>
            {total}
          </p>
        )}

        {group("check").length > 0 && (
          <section className="flex flex-col gap-3">
            <div>
              <SectionHeader title="이름을 확인해 주세요" />
              <p className={helperText}>영수증에 이름이 잘렸거나 흐려요</p>
            </div>
            {list("check")}
          </section>
        )}

        {group("keep").length > 0 && (
          <section className="flex flex-col gap-3">
            <div>
              <SectionHeader title="냉장고에 남길 것" count={group("keep").length} />
              <p className={helperText}>AI가 읽어서 틀릴 수 있어요. 이름을 확인해 주세요</p>
            </div>
            {list("keep")}
          </section>
        )}

        {outCount > 0 && (
          <section className="flex flex-col gap-3">
            <button
              type="button"
              aria-expanded={outOpen}
              onClick={() => setOutOpen(!outOpen)}
              className={`flex items-center gap-2 rounded-12 bg-background-gray-50 p-4 text-left ${focusRing}`}
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-1 font-semibold text-font-gray-900">빼 둔 것 {outCount}개</span>
                <span className="text-body-2 text-font-gray-700">과자·라면·술과 식품이 아닌 물건</span>
              </span>
              <Icon name={outOpen ? "expand_less" : "expand_more"} />
            </button>
            {outOpen && list("out")}
          </section>
        )}
      </div>

      <BottomCta>
        {tooMany && (
          <p role="alert" className="text-body-2 text-font-gray-900">
            한 번에 {RECEIPT_MAX}개까지 남길 수 있어요
          </p>
        )}
        <button
          type="button"
          disabled={picked.length === 0 || tooMany}
          onClick={() => onNext(picked)}
          className={button("primary", "md", "w-full")}
        >
          {picked.length > 0 ? `${picked.length}개 고르고 다음` : "다음"}
        </button>
      </BottomCta>
    </div>

      {leaving && (
        <div onKeyDown={(e) => e.key === "Escape" && setLeaving(false)}>
        <ConfirmModal testId="receipt-leave" title="나갈까요?" description="읽은 재료가 사라져요.">
          <button type="button" autoFocus onClick={() => setLeaving(false)} className={button("secondary", "md", "flex-1")}>
            계속 확인하기
          </button>
          <button type="button" onClick={onLeave} className={button("danger", "md", "flex-1")}>
            나가기
          </button>
        </ConfirmModal>
        </div>
      )}
    </>
  );
}
