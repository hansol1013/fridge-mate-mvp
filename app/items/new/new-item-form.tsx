"use client";

import Link from "next/link";
import { use, useState } from "react";
import { browser } from "react-dom";
import { QUICK_PICKS, formatShort, todayKst } from "@/lib/dates";
import { type Expiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES, type Storage, addItem, readLastStorage } from "@/lib/local-items";
import { type SavedItem, createItem } from "../../item-actions";
import { button, chip, errorText, fieldLabel, helperText, input, notice, sectionTitle, textLink } from "@/app/ui";

// 로그인 전: 이 휴대폰에 저장한다. 마지막 구분은 브라우저 저장소에서 읽는다.
export function LocalNewItemForm() {
  use(browser("마지막으로 고른 보관 구분은 localStorage에 있다."));
  return <NewItemForm mode="local" initialStorage={readLastStorage()} />;
}

// mode: "local" 은 이 휴대폰에, "server" 는 내 가구(서버)에 저장한다 (S7)
export function NewItemForm({
  mode,
  initialStorage,
}: {
  mode: "local" | "server";
  initialStorage: Storage;
}) {
  const [name, setName] = useState("");
  const [storage, setStorage] = useState<Storage>(initialStorage);
  const [expiry, setExpiry] = useState<Expiry | null>(null);
  const [errors, setErrors] = useState<{ name?: string; expiry?: string }>({});
  const [saved, setSaved] = useState<SavedItem | null>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(expiryValue: Expiry) {
    if (mode === "local") {
      setSaved(addItem({ name, storage, expires_on: resolveExpiry(expiryValue, todayKst()) }));
      return;
    }
    // ⑤ 저장 실패 → "다시 시도"
    setPending(true);
    setFailed(false);
    let result: SavedItem | null = null;
    try {
      result = await createItem({ name, storage, expiry: expiryValue });
    } catch {
      // 네트워크 오류도 실패로 보여 준다
    }
    setPending(false);
    if (result) setSaved(result);
    else setFailed(true);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = "재료 이름을 적어 주세요.";
    if (!expiry || (expiry.kind === "date" && !expiry.value)) {
      nextErrors.expiry = "유통기한을 골라 주세요.";
    }
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.expiry || !expiry) return;
    void save(expiry);
  }

  function handleAddAnother() {
    // 구분은 그대로 두고 이름·유통기한만 비운다.
    setName("");
    setExpiry(null);
    setErrors({});
    setSaved(null);
    setFailed(false);
  }

  if (saved) {
    return (
      <div className="flex flex-col gap-3">
        <p className={sectionTitle}>남겼어요</p>
        <p data-testid="saved-summary">
          {saved.name} · {saved.storage} ·{" "}
          {saved.expires_on ? formatShort(saved.expires_on) : "기한 없음"}
        </p>
        <button
          type="button"
          onClick={handleAddAnother}
          className={button("primary")}
        >
          하나 더 남기기
        </button>
        <Link href="/" className={`text-center text-body-2 ${textLink}`}>
          처음으로
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <label className="flex flex-col gap-1">
        <span className={fieldLabel}>이름</span>
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="예: 통돼지고기"
          className={input}
        />
        {errors.name && <span className={errorText}>{errors.name}</span>}
      </label>

      <fieldset className="flex flex-col gap-1">
        <legend className={`mb-2 ${fieldLabel}`}>보관 구분</legend>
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
        <legend className={`mb-2 ${fieldLabel}`}>유통기한</legend>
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
        <label className="mt-2 flex items-center gap-2 text-body-2 text-font-gray-900">
          직접 고르기
          <input
            type="date"
            value={expiry?.kind === "date" ? expiry.value : ""}
            onChange={(e) => setExpiry({ kind: "date", value: e.target.value })}
            className={`h-9 rounded-8 border px-2 text-body-2 ${
              expiry?.kind === "date" ? "border-secondary-700 bg-secondary-100" : "border-border-gray-300"
            }`}
          />
        </label>
        {expiry && expiry.kind !== "date" && (
          <span className={helperText}>
            {expiry.kind === "none"
              ? "기한 없음"
              : `${formatShort(resolveExpiry(expiry, todayKst())!)}까지`}
          </span>
        )}
        {errors.expiry && (
          <span className={errorText}>{errors.expiry}</span>
        )}
      </fieldset>

      {failed && (
        <p data-testid="save-failed" className={notice("error", "justify-between")}>
          <span>저장하지 못했어요</span>
          <button type="submit" className={button("secondary", "sm")}>
            다시 시도
          </button>
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={button("primary")}
      >
        {pending ? "저장하는 중…" : "저장"}
      </button>
    </form>
  );
}
