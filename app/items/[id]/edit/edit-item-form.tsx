"use client";

import { useState, useTransition } from "react";
import { QUICK_PICKS, formatShort, todayKst } from "@/lib/dates";
import { type Expiry, resolveExpiry } from "@/lib/expiry";
import { STORAGES, type Storage } from "@/lib/local-items";
import { deleteItem, editItem } from "./edit-actions";
import { BottomCta, ConfirmModal } from "@/app/components";
import { button, chip, errorText, fieldLabel, helperText, input, notice } from "@/app/ui";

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
    <div className="flex flex-1 flex-col">
      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col">
        <div className="flex flex-col gap-6 px-4 pt-2 pb-8">
        <label className="flex flex-col gap-1">
          <span className={fieldLabel}>이름</span>
          <input
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={input}
          />
          {errors.name && <span className={errorText}>{errors.name}</span>}
        </label>

        <fieldset className="flex flex-col gap-1">
          <legend className={`mb-2 ${fieldLabel}`}>구분</legend>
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
          <label className="mt-3 flex flex-col gap-1">
            <span className="text-body-2 text-font-gray-700">직접 고르기</span>
            <input
              type="date"
              value={expiry.kind === "date" ? expiry.value : ""}
              onChange={(e) => setExpiry({ kind: "date", value: e.target.value })}
              className={`${input} ${expiry.kind === "date" ? "border-border-gray-900" : ""}`}
            />
          </label>
          <span data-testid="expiry-preview" className={helperText}>
            {expiry.kind === "none"
              ? "기한 없음"
              : expiry.kind === "date" && !expiry.value
                ? ""
                : `${formatShort(resolveExpiry(expiry, todayKst())!)}까지`}
          </span>
          {errors.expiry && <span className={errorText}>{errors.expiry}</span>}
        </fieldset>

        {failed === "save" && (
          <p data-testid="save-failed" className={notice("error")}>
            저장하지 못했어요. 다시 해 주세요.
          </p>
        )}
          {/* 지우기: 처음엔 danger-outline, 확인 모달에서 danger (디자인 규칙) */}
          <button
            type="button"
            onClick={() => setConfirming(true)}
            disabled={pending}
            className={button("dangerOutline", "md", "w-full")}
          >
            지우기
          </button>
        </div>
        <BottomCta>
          <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
            {pending ? "저장 중…" : "저장하기"}
          </button>
        </BottomCta>
      </form>

      {confirming && (
        // ③ 확인 (Figma S-07 지우기 확인)
        <ConfirmModal
          testId="delete-confirm"
          title="이 재료를 지울까요?"
          description="잘못 남긴 재료를 없애는 버튼이에요. 지우면 되돌릴 수 없어요. 다 먹은 재료는 지우지 말고 목록에서 처리해 주세요."
        >
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={pending}
            className={button("secondary", "md", "flex-1")}
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className={button("danger", "md", "flex-1")}
          >
            {pending ? "지우는 중…" : "지우기"}
          </button>
          {failed === "delete" && <p className={`basis-full ${errorText}`}>지우지 못했어요. 다시 해 주세요.</p>}
        </ConfirmModal>
      )}
    </div>
  );
}
