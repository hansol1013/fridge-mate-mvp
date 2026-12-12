"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { QUICK_PICKS, formatShort, todayKst } from "@/lib/dates";
import { type Expiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES, type Storage } from "@/lib/local-items";
import { deleteItem, editItem } from "./edit-actions";

const chip = (selected: boolean) =>
  `rounded border px-3 py-2 text-sm ${
    selected ? "border-black bg-black text-white" : "border-gray-300"
  }`;

// 재료 고치기 화면 (slices.md S12)
// ① 고치기 전 ② 저장됨 → / ③ "정말 지울까요?" ④ 지워짐 → /
export function EditItemForm({
  itemId,
  initial,
}: {
  itemId: string;
  initial: { name: string; storage: Storage; expires_on: string | null };
}) {
  const [name, setName] = useState(initial.name);
  const [storage, setStorage] = useState<Storage>(initial.storage);
  const [expiry, setExpiry] = useState<Expiry>(
    initial.expires_on ? { kind: "date", value: initial.expires_on } : { kind: "none" },
  );
  const [errors, setErrors] = useState<{ name?: string; expiry?: string }>({});
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState<"save" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!name.trim()) nextErrors.name = "재료 이름을 적어 주세요.";
    if (expiry.kind === "date" && !expiry.value) nextErrors.expiry = "유통기한을 골라 주세요.";
    setErrors(nextErrors);
    if (nextErrors.name || nextErrors.expiry) return;
    setFailed(null);
    startTransition(async () => {
      // 성공하면 서버가 / 로 보낸다
      const ok = await editItem(itemId, { name, storage, expiry }).catch(() => false);
      if (ok === false) setFailed("save");
    });
  }

  function handleDelete() {
    setFailed(null);
    startTransition(async () => {
      const ok = await deleteItem(itemId).catch(() => false);
      if (ok === false) setFailed("delete");
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <label className="flex flex-col gap-1">
          <span className="font-medium">이름</span>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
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
              const selected = expiry.kind === "quick" && expiry.key === p.key;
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
              aria-pressed={expiry.kind === "none"}
              onClick={() => setExpiry({ kind: "none" })}
              className={chip(expiry.kind === "none")}
            >
              기한 없음
            </button>
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm">
            직접 고르기
            <input
              type="date"
              value={expiry.kind === "date" ? expiry.value : ""}
              onChange={(e) => setExpiry({ kind: "date", value: e.target.value })}
              className={`rounded border px-2 py-1 ${
                expiry.kind === "date" ? "border-black" : "border-gray-300"
              }`}
            />
          </label>
          <span data-testid="expiry-preview" className="text-sm text-gray-600">
            {expiry.kind === "none"
              ? "기한 없음"
              : expiry.kind === "date" && !expiry.value
                ? ""
                : `${formatShort(resolveExpiry(expiry, todayKst())!)}까지`}
          </span>
          {errors.expiry && <span className="text-sm text-red-600">{errors.expiry}</span>}
        </fieldset>

        {failed === "save" && (
          <p data-testid="save-failed" className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">
            저장하지 못했어요. 다시 해 주세요.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-black px-4 py-3 text-white disabled:opacity-50"
        >
          {pending ? "저장하는 중…" : "저장"}
        </button>
      </form>

      <section className="flex flex-col gap-2 border-t border-gray-200 pt-4">
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={pending}
            className="rounded border border-red-300 px-4 py-3 text-red-700 disabled:opacity-50"
          >
            지우기
          </button>
        ) : (
          // ③ 확인
          <div data-testid="delete-confirm" className="flex flex-col gap-2 rounded bg-red-50 p-3">
            <p className="font-medium text-red-800">정말 지울까요?</p>
            <p className="text-sm text-red-800">
              잘못 남긴 재료를 없애는 버튼이에요. 다 먹은 재료는 지우지 말고 목록에서 처리해 주세요.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDelete}
                disabled={pending}
                className="flex-1 rounded bg-red-700 px-3 py-2 text-white disabled:opacity-50"
              >
                {pending ? "지우는 중…" : "지우기"}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={pending}
                className="flex-1 rounded border border-gray-400 px-3 py-2"
              >
                취소
              </button>
            </div>
            {failed === "delete" && (
              <p className="text-sm text-red-800">지우지 못했어요. 다시 해 주세요.</p>
            )}
          </div>
        )}
        <Link href="/" className="text-center text-sm underline">
          고치지 않고 돌아가기
        </Link>
      </section>
    </div>
  );
}
