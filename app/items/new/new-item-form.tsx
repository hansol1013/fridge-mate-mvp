"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import { formatDot, todayKst } from "@/lib/dates";
import { type Expiry, resolveExpiry } from "@/lib/expiry";
import { setFlash } from "@/lib/flash";
import { type GridIngredient, gridIngredients, matchesQuery, recentIngredients } from "@/lib/ingredients";
import { STORAGES, type Storage, addItems, readItems, readLastStorage } from "@/lib/local-items";
import { createItems } from "../../item-actions";
import { buyShoppingItems } from "../../shopping/shopping-actions";
import { BottomCta, Icon } from "@/app/components";
import { button, chip, errorText, fieldLabel, input, notice } from "@/app/ui";

// 재료 남기기 (slices.md S1, decisions.md D6·D7 2026-12-15)
//  1단계 S1-1 재료 고르기: 그리드·초성 검색으로 여러 개 고르기 → "N개 고르고 다음" (2026-12-20: "N개 담기"에서 바꿈, 처음 본 사람 테스트)
//  2단계 S1-2 구분·기한 정하기: 한 번에 정하고, 다른 재료만 행을 눌러 고치기 → "N개 남기기"
// 저장하면 냉장고(S2)로 돌아가 "N개 남겼어요 · 되돌리기" 토스트를 띄운다.

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

type Filter = "전체" | Storage;
const FILTERS: Filter[] = ["전체", ...STORAGES];

/** 유통기한 버튼 (S1-2): +3일 · +7일 · 날짜 고르기 · 기한 없음 */
const EXPIRY_PICKS = [
  { key: "3d", label: "+3일" },
  { key: "1w", label: "+7일" },
] as const;

// id: 살 것에서 온 재료(S19)의 살 것 id. 같은 이름이 둘일 수 있어 이름 대신 쓴다
type Picked = { name: string; storage?: Storage; expiry?: Expiry; id?: string };
const keyOf = (p: Picked) => p.id ?? p.name;

// 로그인 전: 이 휴대폰에 저장한다. 전에 남긴 이름과 마지막 구분은 브라우저 저장소에서 읽는다.
export function LocalNewItemForm() {
  use(browser("전에 남긴 재료와 마지막 구분은 localStorage에 있다."));
  const previous = readItems()
    .slice()
    .reverse()
    .map((item) => ({ name: item.name, storage: item.storage }));
  return <NewItemForm mode="local" initialStorage={readLastStorage()} previous={previous} />;
}

// mode: "local" 은 이 휴대폰에, "server" 는 내 가구(서버)에 저장한다 (S7)
export function NewItemForm({
  mode,
  initialStorage,
  previous,
}: {
  mode: "local" | "server";
  initialStorage: Storage;
  previous: GridIngredient[];
}) {
  const [step, setStep] = useState<"pick" | "set">("pick");
  const [picked, setPicked] = useState<Picked[]>([]);
  const reset = useCallback(() => {
    setStep("pick");
    setPicked([]);
  }, []);

  if (step === "set" && picked.length > 0) {
    return (
      <SetStep
        mode={mode}
        picked={picked}
        setPicked={setPicked}
        initialStorage={initialStorage}
        onBack={() => setStep("pick")}
        onSaved={reset}
      />
    );
  }
  return (
    <PickStep
      previous={previous}
      picked={picked}
      setPicked={setPicked}
      onNext={() => setStep("set")}
    />
  );
}

// 살 것에서 산 재료를 고르고 온 경우 (S19): 이름·구분이 채워진 S1-2 부터. 저장하면 살 것으로 돌아간다
export function BoughtForm({ items }: { items: { id: string; name: string; storage: Storage }[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Picked[]>(items);
  // 저장한 뒤 되돌려서 같은 재료로 다시 오면 처음 상태로 연다
  const [round, setRound] = useState(0);
  const reset = useCallback(() => {
    setPicked(items);
    setRound((n) => n + 1);
  }, [items]);
  return (
    <SetStep
      key={round}
      mode="bought"
      picked={picked}
      setPicked={setPicked}
      initialStorage={null}
      onBack={() => router.push("/shopping")}
      onSaved={reset}
    />
  );
}

// ---------- S1-1 재료 고르기 ----------

function PickStep({
  previous,
  picked,
  setPicked,
  onNext,
}: {
  previous: GridIngredient[];
  picked: Picked[];
  setPicked: (next: Picked[]) => void;
  onNext: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("전체");

  // 그리드: 재료 사전(늘 같은 순서) + 전에 남긴 이름 중 사전에 없는 것 + 직접 고른 이름(목록에 없던 것)
  // 2026-12-20 사용자: 칸 위치가 바뀌지 않게 새로 생긴 칸은 맨 뒤에 붙인다
  const grid = useMemo(() => {
    const base = gridIngredients(previous);
    const known = new Set(base.map((g) => g.name));
    const custom = picked
      .filter((p) => !known.has(p.name))
      .map((p) => ({ name: p.name, storage: p.storage ?? ("기타" as Storage) }));
    return [...base, ...custom];
  }, [previous, picked]);
  // "최근 남긴 재료" 줄 (2026-12-20 사용자): 전체 보기·검색어 없음일 때만
  const recent = useMemo(() => recentIngredients(previous), [previous]);
  const showRecent = recent.length > 0 && filter === "전체" && query.trim() === "";

  const shown = grid.filter(
    (g) => (filter === "전체" || g.storage === filter) && matchesQuery(g.name, query),
  );
  const isPicked = (name: string) => picked.some((p) => p.name === name);
  const toggle = (name: string) =>
    setPicked(isPicked(name) ? picked.filter((p) => p.name !== name) : [...picked, { name }]);

  const typed = query.trim();
  function addTyped() {
    if (!typed || typed.length > 50) return;
    if (!isPicked(typed)) setPicked([...picked, { name: typed }]);
    setQuery("");
    setFilter("전체");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-header shrink-0 items-center gap-1 px-4">
        <Link
          href="/"
          aria-label="닫기"
          className={`-ml-3 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
        >
          <Icon name="close" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-tutie-3 font-semibold text-font-gray-900">
          무엇을 남길까요?
        </h1>
      </header>

      <div className="flex flex-col gap-4 px-4 pt-2 pb-8">
        <label className="relative flex items-center">
          <span className="sr-only">재료 이름 찾기</span>
          <Icon name="search" size={20} className="pointer-events-none absolute left-3 text-icon-gray-700" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (shown.length === 0) addTyped();
              }
            }}
            placeholder="재료 이름 (초성도 돼요)"
            className="h-12 w-full rounded-8 bg-background-gray-50 pr-3 pl-10 text-body-1 text-font-gray-900 placeholder:text-font-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
          />
        </label>

        {showRecent && (
          <section aria-labelledby="recent-title" data-testid="pick-recent" className="flex flex-col gap-2">
            <h2 id="recent-title" className="text-label-m font-semibold text-font-gray-700">
              최근 남긴 재료
            </h2>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
              {recent.map((g) => {
                const on = isPicked(g.name);
                return (
                  <button
                    key={g.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(g.name)}
                    className={`${chip(on)} inline-flex shrink-0 items-center gap-1`}
                  >
                    {on && <Icon name="check" size={20} />}
                    {g.name}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 구분 버튼은 아래 재료 칸을 거르기만 한다. 구분은 다음 화면에서 정한다 (2026-12-20: 이름표로 드러냄) */}
        <h2 className="-mb-2 text-label-m font-semibold text-font-gray-700">모든 재료</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={chip(filter === f)}
            >
              {f}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          // 검색 결과 없음 (Figma S1-1 결과 없음)
          <div data-testid="pick-empty" className="flex flex-col items-center gap-3 pt-8 text-center">
            <p className="text-body-2 text-font-gray-700">
              {typed ? `'${typed}'은(는) 목록에 없어요` : "이 구분에 재료가 없어요"}
            </p>
            {typed && (
              <button type="button" onClick={addTyped} className={button("tonal", "md")}>
                &apos;{typed}&apos; 그대로 고르기
              </button>
            )}
          </div>
        ) : (
          <ul data-testid="pick-grid" className="grid grid-cols-4 gap-2">
            {shown.map((g) => {
              const on = isPicked(g.name);
              return (
                <li key={g.name}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(g.name)}
                    className={`relative flex h-[72px] w-full items-center justify-center rounded-12 border px-1 text-label-m font-medium break-keep ${focusRing} ${
                      on
                        ? "border-primary-700 bg-primary-50 text-font-gray-900"
                        : "border-border-gray-100 bg-background-gray-0 text-font-gray-900 active:bg-background-gray-100"
                    }`}
                  >
                    {on && <Icon name="check" size={20} className="absolute top-1 right-1 text-primary-700" />}
                    {g.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <BottomCta>
        <button
          type="button"
          disabled={picked.length === 0}
          onClick={onNext}
          className={button("primary", "md", "w-full")}
        >
          {picked.length > 0 ? `${picked.length}개 고르고 다음` : "다음"}
        </button>
      </BottomCta>
    </div>
  );
}

// ---------- S1-2 구분·기한 정하기 ----------

function ExpiryButtons({
  value,
  onChange,
}: {
  value: Expiry | null;
  onChange: (next: Expiry) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {EXPIRY_PICKS.map((p) => {
          const on = value?.kind === "quick" && value.key === p.key;
          return (
            <button key={p.key} type="button" aria-pressed={on} onClick={() => onChange({ kind: "quick", key: p.key })} className={chip(on)}>
              {p.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={value?.kind === "date"}
          onClick={() => onChange({ kind: "date", value: value?.kind === "date" ? value.value : "" })}
          className={chip(value?.kind === "date")}
        >
          날짜 고르기
        </button>
        <button
          type="button"
          aria-pressed={value?.kind === "none"}
          onClick={() => onChange({ kind: "none" })}
          className={chip(value?.kind === "none")}
        >
          기한 없음
        </button>
      </div>
      {value?.kind === "date" && (
        <input
          type="date"
          aria-label="유통기한 날짜"
          value={value.value}
          onChange={(e) => onChange({ kind: "date", value: e.target.value })}
          className={input}
        />
      )}
    </div>
  );
}

function StorageButtons({ value, onChange }: { value: Storage | null; onChange: (next: Storage) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {STORAGES.map((s) => (
        <button key={s} type="button" aria-pressed={value === s} onClick={() => onChange(s)} className={chip(value === s)}>
          {s}
        </button>
      ))}
    </div>
  );
}

const isReady = (e: Expiry | null): e is Expiry => !!e && (e.kind !== "date" || !!e.value);

function SetStep({
  mode,
  picked,
  setPicked,
  initialStorage,
  onBack,
  onSaved,
}: {
  mode: "local" | "server" | "bought";
  picked: Picked[];
  setPicked: (next: Picked[]) => void;
  // null: 재료마다 구분이 이미 있다 (살 것에서 옴)
  initialStorage: Storage | null;
  onBack: () => void;
  /** 저장하고 이 화면을 떠난 뒤 부른다: 고른 것과 "저장 중"을 비운다 */
  onSaved: () => void;
}) {
  const router = useRouter();
  const [today] = useState(() => todayKst());
  // [가정] 처음에는 마지막 구분 + "+7일"이 골라져 있다 (Figma S1-2 기본)
  const [bulkStorage, setBulkStorage] = useState<Storage | null>(initialStorage);
  const [bulkExpiry, setBulkExpiry] = useState<Expiry | null>({ kind: "quick", key: "1w" });
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  // 가족이 먼저 사거나 뺀 재료가 섞여 있어 저장하지 않았다 (S19)
  const [gone, setGone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 떠난 화면은 지워지지 않고 숨어 있다가 다시 나온다(cacheComponents). 저장한 뒤 비우지 않으면
  // 다음에 [+]를 눌렀을 때 앞의 재료가 "저장 중…"으로 멈춰 보인다. 숨을 때 effect 정리가 실행된다.
  const saved = useRef(false);
  useEffect(
    () => () => {
      if (!saved.current) return;
      saved.current = false;
      onSaved();
    },
    [onSaved],
  );

  const rows = picked.map((p) => ({
    key: keyOf(p),
    name: p.name,
    storage: p.storage ?? bulkStorage ?? "기타",
    expiry: p.expiry ?? bulkExpiry,
  }));

  // 살 것에서 온 재료는 구분이 채워져 있으니, 한 번에 정하면 모두 그 구분으로 바꾼다
  function pickBulkStorage(next: Storage) {
    setBulkStorage(next);
    if (mode === "bought") setPicked(picked.map((p) => ({ ...p, storage: next })));
  }

  const update = (key: string, change: Partial<Picked>) =>
    setPicked(picked.map((p) => (keyOf(p) === key ? { ...p, ...change } : p)));
  const remove = (key: string) => {
    const next = picked.filter((p) => keyOf(p) !== key);
    setPicked(next);
    if (next.length === 0) onBack();
  };

  function expiryText(e: Expiry | null) {
    if (!isReady(e)) return "날짜를 골라 주세요";
    const date = resolveExpiry(e, today);
    return date ? `${formatDot(date)}까지` : "기한 없음";
  }

  async function save() {
    if (rows.some((r) => !isReady(r.expiry))) {
      setError("유통기한 날짜를 골라 주세요.");
      return;
    }
    setError(null);
    const ready = rows as { key: string; name: string; storage: Storage; expiry: Expiry }[];
    const text = `${ready.length}개 남겼어요`;

    if (mode === "local") {
      const added = addItems(
        ready.map((r) => ({ name: r.name, storage: r.storage, expires_on: resolveExpiry(r.expiry, today) })),
        bulkStorage ?? "냉장",
      );
      setFlash({ text, undo: { kind: "local", ids: added.map((a) => a.local_id) } });
      saved.current = true;
      router.push("/");
      return;
    }

    // 저장 중 (Figma S1-2 저장 중) → 실패하면 "저장하지 못했어요 · 다시 시도" (S1-2 저장 오류)
    setPending(true);
    setFailed(false);

    if (mode === "bought") {
      const shoppingIds = ready.map((r) => r.key);
      const result = await buyShoppingItems(
        ready.map((r) => ({ id: r.key, storage: r.storage, expiry: r.expiry })),
      ).catch(() => ({ status: "failed" as const }));
      if (result.status !== "saved") {
        setPending(false);
        if (result.status === "gone") setGone(true);
        else setFailed(true);
        return;
      }
      setFlash({ text, undo: { kind: "bought", ids: result.ids, shoppingIds } });
      saved.current = true;
      router.push("/shopping");
      router.refresh();
      return;
    }

    let ids: string[] | null = null;
    try {
      ids = await createItems({ items: ready.map(({ name, storage, expiry }) => ({ name, storage, expiry })), lastStorage: bulkStorage });
    } catch {
      // 네트워크 오류도 실패로 보여 준다
    }
    if (!ids) {
      setPending(false);
      setFailed(true);
      return;
    }
    setFlash({ text, undo: { kind: "server", ids } });
    saved.current = true;
    router.push("/");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-header shrink-0 items-center gap-1 px-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로"
          className={`-ml-3 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
        >
          <Icon name="arrow_back_ios_new" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-tutie-3 font-semibold text-font-gray-900">
          {picked.length}개를 남겨요
        </h1>
      </header>

      <div className="flex flex-col gap-6 px-4 pt-2 pb-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-tutie-3 font-semibold text-font-gray-900">한 번에 정하기</h2>
          {/* 2026-12-20: 아직 저장 전이라는 것을 알려 준다 (처음 본 사람 테스트 "담기·남기기 차이") [가정 문구] */}
          <p className="-mt-1 text-body-2 text-font-gray-700">
            구분과 유통기한을 정하고 아래 &apos;{picked.length}개 남기기&apos;를 누르면 냉장고에 들어가요
          </p>
          <div className="flex flex-col gap-2">
            <span className="text-body-2 text-font-gray-700">구분</span>
            <StorageButtons value={bulkStorage} onChange={pickBulkStorage} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-body-2 text-font-gray-700">유통기한</span>
            <ExpiryButtons value={bulkExpiry} onChange={setBulkExpiry} />
          </div>
        </section>

        <section className="flex flex-col gap-1">
          <h2 className="flex items-baseline gap-2">
            <span className="text-tutie-3 font-semibold text-font-gray-900">고른 재료</span>
            <span className="text-label-m font-semibold text-font-gray-700">{picked.length}</span>
          </h2>
          <ul data-testid="picked-list" className="flex flex-col">
            {rows.map((r) => (
              <li key={r.key} className="flex flex-col">
                <div className="flex min-h-14 items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={editing === r.key}
                    onClick={() => setEditing(editing === r.key ? null : r.key)}
                    className={`flex min-w-0 flex-1 items-center gap-2 py-3 text-left ${focusRing}`}
                  >
                    <span className="truncate text-body-1 font-medium text-font-gray-900">{r.name}</span>
                    <span className="inline-flex items-center rounded-4 bg-background-gray-100 px-[6px] py-[2px] text-caption-1 font-medium text-font-gray-700">
                      {r.storage}
                    </span>
                    <span className={`ml-auto shrink-0 text-body-2 ${isReady(r.expiry) ? "text-font-gray-700" : "text-system-red"}`}>
                      {expiryText(r.expiry)}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`${r.name} 빼기`}
                    onClick={() => remove(r.key)}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
                  >
                    <Icon name="close" />
                  </button>
                </div>
                {editing === r.key && (
                  // 재료별 고치는 중 (Figma S1-2 재료별 고치는 중)
                  <div data-testid="row-editor" className="mb-3 flex flex-col gap-3 rounded-12 bg-background-gray-50 p-3">
                    <div className="flex flex-col gap-2">
                      <span className={fieldLabel}>{r.name} 구분</span>
                      <StorageButtons value={r.storage} onChange={(s) => update(r.key, { storage: s })} />
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className={fieldLabel}>{r.name} 유통기한</span>
                      <ExpiryButtons value={r.expiry} onChange={(e) => update(r.key, { expiry: e })} />
                    </div>
                    <button type="button" onClick={() => setEditing(null)} className={button("secondary", "sm", "self-end")}>
                      다 고쳤어요
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        {error && <p className={errorText}>{error}</p>}
        {gone && (
          <p data-testid="save-gone" className={notice("error", "justify-between")}>
            <span>가족이 먼저 처리한 재료가 있어 남기지 않았어요</span>
            <button
              type="button"
              onClick={() => {
                router.push("/shopping");
                router.refresh();
              }}
              className={button("secondary", "sm", "shrink-0")}
            >
              살 것 보기
            </button>
          </p>
        )}
        {failed && (
          <p data-testid="save-failed" className={notice("error", "justify-between")}>
            <span>저장하지 못했어요</span>
            <button type="button" onClick={() => void save()} className={button("secondary", "sm")}>
              다시 시도
            </button>
          </p>
        )}
      </div>

      <BottomCta>
        <button type="button" disabled={pending || gone} onClick={() => void save()} className={button("primary", "md", "w-full")}>
          {pending ? "저장 중…" : `${picked.length}개 남기기`}
        </button>
      </BottomCta>
    </div>
  );
}
