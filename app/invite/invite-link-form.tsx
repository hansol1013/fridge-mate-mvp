"use client";

import { useActionState } from "react";
import { BottomCta } from "@/app/components";
import { type InviteLinkState, openInviteLink } from "@/app/household/manage-actions";
import { button, errorText, fieldLabel, helperText, input, pageTitle } from "@/app/ui";

export function InviteLinkForm() {
  const [state, action, pending] = useActionState<InviteLinkState, FormData>(openInviteLink, { value: "" });

  return (
    <form action={action} noValidate className="flex flex-1 flex-col">
      <div className="flex flex-col gap-6 px-4 pt-2 pb-8">
        <div className="flex flex-col gap-2">
          <h2 className={pageTitle}>초대 링크를 붙여 넣어 주세요</h2>
          <p className={helperText}>가족이 카카오톡 등으로 보낸 링크예요. 링크를 누르면 바로 들어올 수도 있어요.</p>
        </div>
        <label className="flex flex-col gap-1">
          <span className={fieldLabel}>초대 링크</span>
          <input
            name="link"
            defaultValue={state.value}
            inputMode="url"
            autoComplete="off"
            placeholder="https://fridge-mate-mvp.vercel.app/invite/…"
            className={input}
          />
          {state.error && <span className={errorText}>{state.error}</span>}
        </label>
      </div>
      <BottomCta>
        <button type="submit" disabled={pending} className={button("primary", "md", "w-full")}>
          {pending ? "확인 중…" : "다음"}
        </button>
      </BottomCta>
    </form>
  );
}
