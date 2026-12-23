"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { browser } from "react-dom";
import { QUICK_PICKS, type QuickPickKey, formatDot, formatKoreanDay, todayKst } from "@/lib/dates";
import { type Expiry, resolveExpiry } from "@/lib/expiry";
import { usualExpiry } from "@/lib/usual-expiry";
import { leaveToPrevious, usePhoneBack } from "@/lib/phone-back";
import { RECEIPT_MAX, type Receipt, type ReceiptRead } from "@/lib/receipt";
import { type AddStep, dropPhotos, heldPhotos, openNext } from "@/lib/receipt-handoff";
import { ReceiptReading } from "./receipt-reading";
import { ReceiptStep } from "./receipt-step";
import { setFlash } from "@/lib/flash";
import { type GridIngredient, gridIngredients, matchesQuery, recentIngredients } from "@/lib/ingredients";
import { STORAGES, type Storage, addItems, readItems, readLastStorage } from "@/lib/local-items";
import { createItems } from "../../item-actions";
import { buyShoppingItems } from "../../shopping/shopping-actions";
import { BottomCta, Icon } from "@/app/components";
import { Chip } from "@/app/chip";
import { Dropdown } from "@/app/dropdown";
import { IngredientThumb } from "@/app/ingredient-thumb";
import { button, card, errorText, input, notice } from "@/app/ui";

// 재료 남기기 (slices.md S1, decisions.md D6·D7 2026-12-15)
//  1단계 S1-1 재료 고르기: 그리드·초성 검색으로 여러 개 고르기 → "N개 고르고 다음" (2026-12-20: "N개 담기"에서 바꿈, 처음 본 사람 테스트)
//  2단계 S1-2 구분·기한 정하기: 문장에서 모두 정하고, 다른 재료만 행을 눌러 고치기 → "N개 남기기"
// 저장하면 냉장고(S2)로 돌아가 "N개 남겼어요 · 되돌리기" 토스트를 띄운다.

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

type Filter = "전체" | Storage;
const FILTERS: Filter[] = ["전체", ...STORAGES];

// id: 살 것에서 온 재료(S19)의 살 것 id. 같은 이름이 둘일 수 있어 이름 대신 쓴다
// storage·expiry: 그 재료만 따로 정한 값. listStorage: 살 것 목록에 적혀 있던 구분, 또는 영수증·재료 목록에서 정한 구분(S24)
type Picked = { name: string; storage?: Storage; expiry?: Expiry; id?: string; listStorage?: Storage };
const keyOf = (p: Picked) => p.id ?? p.name;

/** 문장에서 한꺼번에 정한 값. storage 가 null 이면 살 것 목록에 적힌 구분을, expiry 가 null 이면 재료별 보통 기한을 따른다 (S22) */
type Bulk = { storage: Storage | null; expiry: Expiry | null };

// 로그인 전: 이 휴대폰에 저장한다. 전에 남긴 이름과 마지막 구분은 브라우저 저장소에서 읽는다.
export function LocalNewItemForm({ receipt, photoId }: { receipt?: Receipt; photoId?: string }) {
  use(browser("전에 남긴 재료와 마지막 구분은 localStorage에 있다."));
  const previous = readItems()
    .slice()
    .reverse()
    .map((item) => ({ name: item.name, storage: item.storage }));
  return <NewItemForm mode="local" initialStorage={readLastStorage()} previous={previous} receipt={receipt} photoId={photoId} />;
}

// mode: "local" 은 이 휴대폰에, "server" 는 내 가구(서버)에 저장한다 (S7)
export function NewItemForm({
  mode,
  initialStorage,
  previous,
  receipt: firstReceipt,
  photoId,
}: {
  mode: "local" | "server";
  initialStorage: Storage;
  previous: GridIngredient[];
  /** 읽은 영수증이 있으면 확인하기(S24-3)부터 연다 */
  receipt?: Receipt;
  /** [+] 창에서 고른 영수증 사진의 번호. 있으면 읽는 중(S24-2)부터 연다 */
  photoId?: string;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState(() => (photoId ? heldPhotos(photoId) : null));
  const [receipt, setReceipt] = useState<Receipt | ReceiptRead | null>(firstReceipt ?? null);
  // 읽은 영수증이 끝났거나(left), 새로 고쳐서 사진이 사라졌으면(lost) 보여 줄 것이 없다
  const [ended, setEnded] = useState<"left" | "lost" | null>(photoId && !photos ? "lost" : null);
  // 영수증 재료로 시작했으면 S1-2에 "알맞은 칸에"를 둔다
  const [fromReceipt, setFromReceipt] = useState(false);
  const [step, setStep] = useState<"pick" | "set">("pick");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [bulk, setBulk] = useState<Bulk>({ storage: initialStorage, expiry: null });

  // 영수증을 그만두고 보던 화면으로 돌아가 창을 다시 연다
  const leaving = useRef(false);
  function leave(open: AddStep) {
    dropPhotos();
    setPhotos(null);
    setReceipt(null);
    if (!photoId) return router.replace("/");
    leaving.current = true;
    setEnded("left");
    openNext(open);
    leaveToPrevious();
  }
  useEffect(() => {
    if (!ended) return;
    // 방금 떠나는 중이면 기다린다. 나중에 앞으로 가기 등으로 다시 왔을 때만 냉장고로 보낸다
    if (leaving.current) leaving.current = false;
    else router.replace("/");
  }, [ended, router]);

  // 저장하는 중에는 화면 속 [뒤로]처럼 휴대폰의 뒤로도 막는다. 같은 재료를 두 번 남기지 않게
  const [saving, setSaving] = useState(false);
  // 휴대폰의 뒤로 가기: 읽는 중이면 그만두기, S1-2면 S1-1로. 확인하기(S24-3)는 receipt-step.tsx 가 받는다
  const setting = !receipt && step === "set" && picked.length > 0;
  const back = usePhoneBack(ended ? null : photos ? "read" : setting ? "set" : null, () =>
    saving ? false : photos ? leave("way") : setStep("pick"),
  );

  const reset = useCallback(() => {
    setSaving(false);
    // 다 쓴 영수증 주소로 뒤로 오면 냉장고로 보낸다
    if (photoId) setEnded("left");
    setStep("pick");
    setFromReceipt(false);
    setPicked([]);
    // 구분은 마지막에 고른 것을 남긴다
    setBulk((b) => ({ storage: b.storage ?? initialStorage, expiry: null }));
  }, [initialStorage, photoId]);

  if (ended) return null;

  if (photos) {
    return (
      <ReceiptReading
        files={photos}
        onRead={(result) => {
          dropPhotos();
          setPhotos(null);
          setReceipt(result);
        }}
        onQuit={() => leave("way")}
        onRetake={() => leave("receipt")}
        onType={() =>
          back(() => {
            dropPhotos();
            setPhotos(null);
          })
        }
      />
    );
  }

  if (receipt) {
    return (
      <ReceiptStep
        receipt={receipt}
        onLeave={() => leave("way")}
        onNext={(items) => {
          setPicked(items.map(({ name, storage }) => ({ name, listStorage: storage })));
          setBulk({ storage: null, expiry: null });
          setReceipt(null);
          setFromReceipt(true);
          setStep("set");
        }}
      />
    );
  }

  if (step === "set" && picked.length > 0) {
    return (
      <SetStep
        mode={mode}
        byList={fromReceipt}
        picked={picked}
        setPicked={setPicked}
        bulk={bulk}
        setBulk={setBulk}
        onBack={() => back()}
        onSaving={setSaving}
        onSaved={reset}
      />
    );
  }
  return (
    <PickStep
      previous={previous}
      picked={picked}
      setPicked={setPicked}
      onNext={() => {
        // 재료가 하나면 "재료마다 보통 기한" 선택지가 없으므로 앞에서 한꺼번에 정한 기한을 비운다 (S22)
        if (picked.length === 1) setBulk({ ...bulk, expiry: null });
        setStep("set");
      }}
    />
  );
}

// 살 것에서 산 재료를 고르고 온 경우 (S19): 이름·구분이 채워진 S1-2 부터. 저장하면 살 것으로 돌아간다
export function BoughtForm({ items }: { items: { id: string; name: string; storage: Storage }[] }) {
  const router = useRouter();
  const start = useCallback(() => items.map(({ id, name, storage }) => ({ id, name, listStorage: storage })), [items]);
  const [picked, setPicked] = useState<Picked[]>(start);
  const [bulk, setBulk] = useState<Bulk>({ storage: null, expiry: null });
  // 저장한 뒤 되돌려서 같은 재료로 다시 오면 처음 상태로 연다
  const [round, setRound] = useState(0);
  const reset = useCallback(() => {
    setPicked(start());
    setBulk({ storage: null, expiry: null });
    setRound((n) => n + 1);
  }, [start]);
  return (
    <SetStep
      key={round}
      mode="bought"
      byList
      picked={picked}
      setPicked={setPicked}
      bulk={bulk}
      setBulk={setBulk}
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
      .map((p) => ({ name: p.name, storage: p.storage ?? p.listStorage ?? ("기타" as Storage) }));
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
    setPicked(
      isPicked(name)
        ? picked.filter((p) => p.name !== name)
        : [...picked, { name, listStorage: grid.find((g) => g.name === name)?.storage }],
    );

  const typed = query.trim();
  function addTyped() {
    if (!typed || typed.length > 50) return;
    if (!isPicked(typed)) setPicked([...picked, { name: typed, listStorage: grid.find((g) => g.name === typed)?.storage }]);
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
                  <Chip key={g.name} selected={on} onClick={() => toggle(g.name)}>
                    {g.name}
                  </Chip>
                );
              })}
            </div>
          </section>
        )}

        {/* 구분 버튼은 아래 재료 칸을 거르기만 한다. 구분은 다음 화면에서 정한다 (2026-12-20: 이름표로 드러냄) */}
        <h2 className="-mb-2 text-label-m font-semibold text-font-gray-700">모든 재료</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
          {FILTERS.map((f) => (
            <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f}
            </Chip>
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
                    {on && <Icon name="check" size={20} className="absolute top-1 left-1 text-primary-700" />}
                    {g.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <BottomCta>
        {picked.length > RECEIPT_MAX && (
          <p role="alert" className="text-body-2 text-font-gray-900">
            한 번에 {RECEIPT_MAX}개까지 남길 수 있어요
          </p>
        )}
        <button
          type="button"
          disabled={picked.length === 0 || picked.length > RECEIPT_MAX}
          onClick={onNext}
          className={button("primary", "md", "w-full")}
        >
          {picked.length > 0 ? `${picked.length}개 고르고 다음` : "다음"}
        </button>
      </BottomCta>
    </div>
  );
}

// ---------- S1-2 구분·기한 정하기 (2안 "문장으로 고르기", 2026-12-23) ----------
// 값의 순서: 살 것에서 온 구분 < 문장에서 한꺼번에 정한 값 < 재료마다 따로 정한 값.
// 따로 정한 값(Picked.storage·expiry)은 문장을 다시 바꿔도 그대로 둔다. 구분과 기한은 따로 본다.

/** 문장에 넣는 구분: 냉장으로 · 소스로 · 기타로 */
const storageTo = (s: Storage) => `${s}${s === "소스" || s === "기타" ? "로" : "으로"}`;

const sameExpiry = (a: Expiry, b: Expiry, today: string) => resolveExpiry(a, today) === resolveExpiry(b, today);

// 보통 기한("며칠 뒤")을 화면의 선택지에 맞춘다: 3일·7일·2주·한 달 뒤와 같은 날이면 그 칩, 아니면 날짜 칸
function asChoice(expiry: Expiry, today: string): Expiry {
  if (expiry.kind !== "days") return expiry;
  const same = QUICK_PICKS.find((p) => sameExpiry({ kind: "quick", key: p.key }, expiry, today));
  return same ? { kind: "quick", key: same.key } : { kind: "date", value: resolveExpiry(expiry, today)! };
}

function StorageChoices({ label, value, onChange }: { label: string; value: Storage | null; onChange: (next: Storage) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {STORAGES.map((s) => (
        <Chip key={s} selected={value === s} onClick={() => onChange(s)}>
          {s}
        </Chip>
      ))}
    </div>
  );
}

// "날짜 고르기"를 눌러도 날짜를 고르기 전에는 앞의 값이 남는다(picking). 그 상태로 남기면 날짜 칸 아래에 알린다.
function ExpiryChoices({
  label,
  value,
  picking,
  error,
  dateRef,
  onPicking,
  onChange,
}: {
  label: string;
  value: Expiry;
  picking: boolean;
  error: string | null;
  /** 날짜 칸. 남기기를 막을 때 이 칸을 보여 준다 */
  dateRef: React.Ref<HTMLInputElement>;
  onPicking: () => void;
  onChange: (next: Expiry) => void;
}) {
  const errorId = useId();
  const dateOn = picking || value.kind === "date";
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={label} className="flex flex-wrap gap-2">
        {QUICK_PICKS.map((p) => {
          const on = !picking && value.kind === "quick" && value.key === p.key;
          return (
            <Chip key={p.key} selected={on} onClick={() => onChange({ kind: "quick", key: p.key })}>
              {p.label}
            </Chip>
          );
        })}
        <Chip selected={dateOn} onClick={() => value.kind !== "date" && onPicking()}>
          날짜 고르기
        </Chip>
        <Chip selected={!picking && value.kind === "none"} onClick={() => onChange({ kind: "none" })}>
          기한 없음
        </Chip>
      </div>
      {dateOn && (
        <input
          ref={dateRef}
          type="date"
          aria-label={`${label} 날짜`}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          value={!picking && value.kind === "date" ? value.value : ""}
          onChange={(e) => (e.target.value ? onChange({ kind: "date", value: e.target.value }) : onPicking())}
          className={`${input} w-full`}
        />
      )}
      {error && (
        <p id={errorId} role="alert" className={errorText}>
          {error}
        </p>
      )}
    </div>
  );
}

const BULK_STORAGE = "bulk:storage";
const BULK_EXPIRY = "bulk:expiry";
const LIST_STORAGE = "list";
const LIST_STORAGE_TEXT = "알맞은 칸에";
const USUAL_EXPIRY = "usual";

function SetStep({
  mode,
  byList,
  picked,
  setPicked,
  bulk,
  setBulk,
  onBack,
  onSaving,
  onSaved,
}: {
  mode: "local" | "server" | "bought";
  /** 재료마다 정해 둔 구분이 있다: 살 것(S19)·영수증(S24)에서 옴 */
  byList: boolean;
  picked: Picked[];
  setPicked: (next: Picked[]) => void;
  /** 문장에서 한꺼번에 정한 값. 앞 단계에 다녀와도 남도록 부모가 갖고 있다 */
  bulk: Bulk;
  setBulk: (next: Bulk) => void;
  onBack: () => void;
  /** 저장을 시작하거나 실패해서 멈출 때 부른다 */
  onSaving?: (saving: boolean) => void;
  /** 저장하고 이 화면을 떠난 뒤 부른다: 고른 것과 "저장 중"을 비운다 */
  onSaved: () => void;
}) {
  const router = useRouter();
  const [today] = useState(() => todayKst());
  // 펼친 곳은 하나뿐: 문장의 구분·기한 또는 재료 한 줄
  const [open, setOpen] = useState<string | null>(null);
  // 펼친 곳에서 "날짜 고르기"만 누르고 아직 날짜를 고르지 않았다
  const [picking, setPicking] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  // 가족이 먼저 사거나 뺀 재료가 섞여 있어 저장하지 않았다 (S19)
  const [gone, setGone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 떠난 화면은 지워지지 않고 숨어 있다가 다시 나온다(cacheComponents). 저장한 뒤 비우지 않으면
  // 다음에 [+]를 눌렀을 때 앞의 재료가 "저장 중…"으로 멈춰 보인다. 숨을 때 effect 정리가 실행된다.
  const saved = useRef(false);
  const shown = useRef(false);
  useEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
      // 펼친 채로 떠났으면 다시 왔을 때 닫혀 있게 한다
      setOpen(null);
      setPicking(false);
      if (!saved.current) return;
      saved.current = false;
      onSaved();
    };
  }, [onSaved]);
  // 저장이 끝나기 전에 휴대폰의 뒤로 가기로 이미 떠났으면 바로 비운다(같은 재료를 두 번 남기지 않게)
  function markSaved() {
    // 재료가 하나였으면 그 재료의 구분이 다음에 처음으로 골라질 구분이다
    if (single && bulk.storage) setBulk({ ...bulk, storage: rows[0].storage });
    if (shown.current) saved.current = true;
    else onSaved();
  }

  // 이번에 펼친 재료에서 날짜를 골랐다
  const datePicked = useRef(false);
  const dateRef = useRef<HTMLInputElement>(null);

  const total = picked.length;
  const single = total === 1;
  const storageOf = (p: Picked): Storage => p.storage ?? bulk.storage ?? p.listStorage ?? "기타";
  // 따로 정하지 않았을 때의 기한: 문장에서 고른 기한, 고르지 않았으면 그 재료의 보통 기한 (S22)
  const sharedExpiry = (p: Picked): Expiry => bulk.expiry ?? usualExpiry(p.name, storageOf(p));
  const rows = picked.map((p) => ({
    key: keyOf(p),
    name: p.name,
    storage: storageOf(p),
    expiry: p.expiry ?? sharedExpiry(p),
    custom: !!(p.storage || p.expiry),
  }));
  // 문장에 보일 기한. 문장을 따르는 재료들의 날짜가 서로 다르면 null
  const following = single ? rows.map((r) => r.expiry) : picked.filter((p) => !p.expiry).map(sharedExpiry);
  const sentenceExpiry =
    following.length > 0 && following.every((e) => sameExpiry(e, following[0], today)) ? following[0] : null;
  const sentenceChoice = sentenceExpiry && asChoice(sentenceExpiry, today);
  const expiryValue =
    !single && !bulk.expiry ? USUAL_EXPIRY : sentenceChoice?.kind === "quick" ? sentenceChoice.key : null;
  const expiryOptions = [
    ...(single ? [] : [{ value: USUAL_EXPIRY, label: "재료마다 보통 기한" }]),
    ...QUICK_PICKS.map((p) => ({ value: p.key as string, label: p.label })),
  ];
  // 살 것이나 영수증에서 왔으면 재료마다 정해 둔 구분으로 되돌릴 수 있게 맨 위에 둔다
  const storageOptions = [
    ...(byList && !single ? [{ value: LIST_STORAGE, label: LIST_STORAGE_TEXT }] : []),
    ...STORAGES.map((s) => ({ value: s, label: s })),
  ];
  const ownStorage = picked.filter((p) => p.storage).length;
  const ownExpiry = picked.filter((p) => p.expiry).length;
  const ownAny = rows.filter((r) => r.custom).length;

  function show(next: string | null, list = picked) {
    // 고치던 재료를 닫을 때, 고른 날짜가 문장과 같으면 "따로 정함"을 푼다
    if (datePicked.current && list.some((p) => keyOf(p) === open && p.expiry && sameExpiry(p.expiry, sharedExpiry(p), today))) {
      setPicked(list.map((p) => (keyOf(p) === open ? { ...p, expiry: undefined } : p)));
    }
    datePicked.current = false;
    setOpen(next);
    setPicking(false);
    setError(null);
  }
  const toggle = (key: string) => show(open === key ? null : key);
  const startPicking = () => {
    setPicking(true);
    setError(null);
  };

  // 재료가 하나면 문장이 곧 그 재료다. 구분은 문장 값으로, 기한은 그 재료의 값으로 적는다
  function pickBulkStorage(storage: Storage | null) {
    setBulk({ ...bulk, storage });
    if (single) setPicked(picked.map((p) => ({ ...p, storage: undefined })));
    show(null);
  }
  function pickBulkExpiry(expiry: Expiry | null) {
    // 재료가 하나면 그 재료에만 적는다. 문장에 적으면 다른 재료로 바꿨을 때 보통 기한이 채워지지 않는다 (S22)
    if (single && expiry) {
      setPicked(picked.map((p) => ({ ...p, expiry: sameExpiry(expiry, sharedExpiry(p), today) ? undefined : expiry })));
    } else {
      setBulk({ ...bulk, expiry });
    }
    show(null);
  }

  // 문장과 같은 값을 고르면 "따로 정함"이 풀리고 다시 문장을 따른다
  function pickOwnStorage(key: string, storage: Storage) {
    setPicked(
      picked.map((p) =>
        keyOf(p) === key ? { ...p, storage: storage === (bulk.storage ?? p.listStorage) ? undefined : storage } : p,
      ),
    );
  }
  function pickOwnExpiry(key: string, expiry: Expiry) {
    setPicking(false);
    setError(null);
    // 날짜 칸에서 고르는 도중에는 풀지 않는다(칸이 사라진다). 닫을 때 show에서 푼다
    datePicked.current = expiry.kind === "date";
    const follow = (p: Picked) => expiry.kind !== "date" && sameExpiry(expiry, sharedExpiry(p), today);
    setPicked(picked.map((p) => (keyOf(p) === key ? { ...p, expiry: follow(p) ? undefined : expiry } : p)));
  }

  const remove = (key: string) => {
    const next = picked.filter((p) => keyOf(p) !== key);
    setPicked(next);
    // 문장이 정할 재료가 남지 않으면 펼친 선택지도 닫는다
    const orphan =
      (open === BULK_STORAGE && next.every((p) => p.storage)) || (open === BULK_EXPIRY && next.every((p) => p.expiry));
    if (open === key || orphan) show(null, next);
    if (next.length === 0) {
      setBulk({ ...bulk, expiry: null });
      onBack();
    }
  };

  function expiryDot(e: Expiry) {
    const date = resolveExpiry(e, today);
    return date ? `${formatDot(date)}까지` : "기한 없음";
  }
  function expirySentence(e: Expiry) {
    const date = resolveExpiry(e, today);
    return date ? `${formatKoreanDay(date)}까지예요` : "없어요";
  }

  async function save() {
    if (picking) {
      setError("날짜를 골라 주세요.");
      // 목록이 길면 날짜 칸이 화면 밖에 있다
      dateRef.current?.focus({ preventScroll: true });
      dateRef.current?.scrollIntoView({ block: "center" });
      return;
    }
    setError(null);
    const text = `${rows.length}개 남겼어요`;
    const lastStorage = single ? rows[0].storage : bulk.storage;

    if (mode === "local") {
      const added = addItems(
        rows.map((r) => ({ name: r.name, storage: r.storage, expires_on: resolveExpiry(r.expiry, today) })),
        lastStorage ?? "냉장",
      );
      setFlash({ text, undo: { kind: "local", ids: added.map((a) => a.local_id) } });
      markSaved();
      router.replace("/");
      return;
    }

    // 저장 중 (Figma S1-2 저장 중) → 실패하면 "저장하지 못했어요 · 다시 시도" (S1-2 저장 오류)
    show(null);
    setPending(true);
    onSaving?.(true);
    setFailed(false);

    if (mode === "bought") {
      const shoppingIds = rows.map((r) => r.key);
      const result = await buyShoppingItems(
        rows.map((r) => ({ id: r.key, storage: r.storage, expiry: r.expiry })),
      ).catch(() => ({ status: "failed" as const }));
      if (result.status !== "saved") {
        setPending(false);
        if (result.status === "gone") setGone(true);
        else setFailed(true);
        return;
      }
      setFlash({ text, undo: { kind: "bought", ids: result.ids, shoppingIds } });
      markSaved();
      router.push("/shopping");
      router.refresh();
      return;
    }

    let ids: string[] | null = null;
    try {
      ids = await createItems({
        items: rows.map(({ name, storage, expiry }) => ({ name, storage, expiry })),
        lastStorage,
      });
    } catch {
      // 네트워크 오류도 실패로 보여 준다
    }
    if (!ids) {
      setPending(false);
      onSaving?.(false);
      setFailed(true);
      return;
    }
    // replace: 뒤로 가기용으로 쌓아 둔 기록 자리를 냉장고로 바꾼다 (lib/phone-back.ts)
    setFlash({ text, undo: { kind: "server", ids } });
    markSaved();
    router.replace("/");
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex h-header shrink-0 items-center gap-1 px-4">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            show(null);
            onBack();
          }}
          aria-label="뒤로"
          className={`-ml-3 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
        >
          <Icon name="arrow_back_ios_new" />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-tutie-3 font-semibold text-font-gray-900">{total}개를 남겨요</h1>
      </header>

      {/* 저장하는 동안에는 아무것도 바꾸지 못하게 한다 */}
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-8 px-4 pt-2 pb-8">
        <section aria-label="모두 정하기" className="flex flex-col gap-3">
          <div data-testid="bulk-sentence" className="flex flex-col gap-2 text-tutie-3 font-semibold text-font-gray-900 min-[360px]:text-tutie-2">
            <div className="flex flex-wrap items-center gap-x-2">
              {!single && ownStorage === total ? (
                <span className="flex min-h-11 items-center">구분은 재료마다 정했어요</span>
              ) : (
                <>
                  <span>{single ? "1개를" : ownStorage > 0 ? `나머지 ${total - ownStorage}개는` : `${total}개 모두`}</span>
                  <Dropdown
                    label={single ? "구분" : "모두의 구분"}
                    text={single ? storageTo(rows[0].storage) : bulk.storage ? storageTo(bulk.storage) : LIST_STORAGE_TEXT}
                    value={single ? rows[0].storage : (bulk.storage ?? LIST_STORAGE)}
                    options={storageOptions}
                    open={open === BULK_STORAGE}
                    onOpenChange={(on) => show(on ? BULK_STORAGE : null)}
                    onChange={(v) => pickBulkStorage(v === LIST_STORAGE ? null : (v as Storage))}
                  />
                  <span>남겨요</span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2">
              {!single && ownExpiry === total ? (
                <span className="flex min-h-11 items-center">유통기한은 재료마다 정했어요</span>
              ) : (
                <>
                  <span>유통기한은</span>
                  {/* 날짜 고르기와 기한 없음은 재료마다 "바꾸기"에서 고른다 (2026-12-23 사용자) */}
                  <Dropdown
                    label={single ? "유통기한" : "모두의 유통기한"}
                    text={sentenceExpiry ? expirySentence(sentenceExpiry) : "재료마다 달라요"}
                    value={expiryValue}
                    options={expiryOptions}
                    open={open === BULK_EXPIRY}
                    onOpenChange={(on) => show(on ? BULK_EXPIRY : null)}
                    onChange={(v) => pickBulkExpiry(v === USUAL_EXPIRY ? null : { kind: "quick", key: v as QuickPickKey })}
                  />
                </>
              )}
            </div>
          </div>
          {!single && ownAny > 0 && (
            <p data-testid="own-note" className="text-body-2 text-font-gray-700">
              따로 정한 {ownAny}개는 그대로 둬요
            </p>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-label-l font-semibold text-font-gray-900">{single ? "고른 재료" : "다르게 둘 재료가 있나요?"}</h2>
          <ul data-testid="picked-list" className={`${card} divide-y divide-border-gray-100 overflow-hidden`}>
            {rows.map((r) => {
              const editing = open === r.key;
              const summary = (
                <>
                  <IngredientThumb name={r.name} storage={r.storage} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-body-1 font-semibold break-keep text-font-gray-900 [overflow-wrap:anywhere]">{r.name}</span>
                    <span className="text-body-2 text-font-gray-700">
                      <span className="whitespace-nowrap">
                        {r.storage} · {expiryDot(r.expiry)}
                      </span>
                      {!single && r.custom && (
                        <>
                          {" "}
                          <span className="font-semibold whitespace-nowrap text-font-gray-900">따로 정함</span>
                        </>
                      )}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={r.key}>
                  <div className="flex min-h-16 items-center pr-1 pl-3">
                    <button
                      type="button"
                      aria-expanded={editing}
                      onClick={() => toggle(r.key)}
                      className={`flex min-w-0 flex-1 items-center gap-3 rounded-8 py-2 text-left ${focusRing}`}
                    >
                      {summary}
                      <span className="flex shrink-0 items-center text-label-m font-medium text-font-gray-700">
                        <span className="max-[359px]:sr-only">{editing ? "닫기" : "바꾸기"}</span>
                        <Icon name={editing ? "keyboard_arrow_up" : "keyboard_arrow_down"} size={20} />
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`${r.name} 빼기`}
                      onClick={() => remove(r.key)}
                      className={`ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-8 text-icon-gray-600 ${focusRing}`}
                    >
                      <Icon name="close" size={20} />
                    </button>
                  </div>
                  {editing && (
                    // 재료별 고치는 중 (Figma S1-2 재료별 고치는 중)
                    <div data-testid="row-editor" className="flex flex-col gap-4 px-3 pt-1 pb-4">
                      <StorageChoices label={`${r.name} 구분`} value={r.storage} onChange={(s) => pickOwnStorage(r.key, s)} />
                      <ExpiryChoices
                        label={`${r.name} 유통기한`}
                        value={asChoice(r.expiry, today)}
                        picking={picking}
                        error={error}
                        dateRef={dateRef}
                        onPicking={startPicking}
                        onChange={(e) => pickOwnExpiry(r.key, e)}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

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
      </fieldset>

      <BottomCta>
        <button type="button" disabled={pending || gone} onClick={() => void save()} className={button("primary", "md", "w-full")}>
          {pending ? "저장 중…" : `${total}개 남기기`}
        </button>
      </BottomCta>
    </div>
  );
}
