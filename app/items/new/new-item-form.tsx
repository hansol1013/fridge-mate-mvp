"use client";

import Link from "next/link";
import { use, useState } from "react";
import { browser } from "react-dom";
import {
  QUICK_PICKS,
  type QuickPickKey,
  formatShort,
  quickPickDate,
  todayKst,
} from "@/lib/dates";
import {
  STORAGES,
  type LocalItem,
  type Storage,
  addItem,
  readLastStorage,
} from "@/lib/local-items";

// 유통기한 선택: 빠른 선택 / 기한 없음 / 달력
type Expiry =
  | { kind: "quick"; key: QuickPickKey }
  | { kind: "none" }
  | { kind: "date"; value: string };

function resolveExpiry(expiry: Expiry): string | null {
  if (expiry.kind === "none") return null;
  if (expiry.kind === "date") return expiry.value;
  return quickPickDate(expiry.key, todayKst());
}

const chip = (selected: boolean) =>
  `rounded border px-3 py-2 text-sm ${
    selected ? "border-black bg-black text-white" : "border-gray-300"
  }`;

export function NewItemForm() {
  // 마지막으로 고른 구분을 브라우저 저장소에서 읽는다.
  use(browser("마지막으로 고른 보관 구분은 localStorage에 있다."));

  const [name, setName] = useState("");
  const [storage, setStorage] = useState<Storage>(() => readLastStorage());
  const [expiry, setExpiry] = useState<Expiry | null>(null);
  const [errors, setErrors] = useState<{ name?: string; expiry?: string }>({});
  const [saved, setSaved] = useState<LocalItem | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = "재료 이름을 적어 주세요.";
    if (!expiry || (expiry.kind === "date" && !expiry.value)) {
      nextErrors.expiry = "유통기한을 골라 주세요.";
    }
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.expiry || !expiry) return;

    setSaved(addItem({ name, storage, expires_on: resolveExpiry(expiry) }));
  }

  function handleAddAnother() {
    // 구분은 그대로 두고 이름·유통기한만 비운다.
    setName("");
    setExpiry(null);
    setErrors({});
    setSaved(null);
  }

  if (saved) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-lg font-semibold">남겼어요</p>
        <p data-testid="saved-summary">
          {saved.name} · {saved.storage} ·{" "}
          {saved.expires_on ? formatShort(saved.expires_on) : "기한 없음"}
        </p>
        <button
          type="button"
          onClick={handleAddAnother}
          className="rounded bg-black px-4 py-3 text-white"
        >
          하나 더 남기기
        </button>
        <Link href="/" className="text-center underline">
          처음으로
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <label className="flex flex-col gap-1">
        <span className="font-medium">이름</span>
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 통돼지고기"
          className="rounded border border-gray-300 px-3 py-2"
        />
        {errors.name && <span className="text-sm text-red-600">{errors.name}</span>}
      </label>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 font-medium">보관 구분</legend>
        <div className="flex flex-wrap gap-2">
          {STORAGES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={storage === s}
              onClick={() => setStorage(s)}
              className={chip(storage === s)}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 font-medium">유통기한</legend>
        <div className="flex flex-wrap gap-2">
          {QUICK_PICKS.map((p) => {
            const selected = expiry?.kind === "quick" && expiry.key === p.key;
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={selected}
                onClick={() => setExpiry({ kind: "quick", key: p.key })}
                className={chip(selected)}
              >
                {p.label}
              </button>
            );
          })}
          <button
            type="button"
            aria-pressed={expiry?.kind === "none"}
            onClick={() => setExpiry({ kind: "none" })}
            className={chip(expiry?.kind === "none")}
          >
            기한 없음
          </button>
        </div>
        <label className="mt-2 flex items-center gap-2 text-sm">
          직접 고르기
          <input
            type="date"
            value={expiry?.kind === "date" ? expiry.value : ""}
            onChange={(e) => setExpiry({ kind: "date", value: e.target.value })}
            className={`rounded border px-2 py-1 ${
              expiry?.kind === "date" ? "border-black" : "border-gray-300"
            }`}
          />
        </label>
        {expiry && expiry.kind !== "date" && (
          <span className="text-sm text-gray-600">
            {expiry.kind === "none"
              ? "기한 없음"
              : `${formatShort(resolveExpiry(expiry)!)}까지`}
          </span>
        )}
        {errors.expiry && (
          <span className="text-sm text-red-600">{errors.expiry}</span>
        )}
      </fieldset>

      <button type="submit" className="rounded bg-black px-4 py-3 text-white">
        저장
      </button>
    </form>
  );
}
