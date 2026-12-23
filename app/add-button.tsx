"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ADD_RECEIPT_PATH, type AddStep, PHOTO_COUNT_MAX, holdPhotos, takeOpenNext } from "@/lib/receipt-handoff";
import { Icon } from "./components";
import { type ReceiptState, agreeReceipt, receiptState } from "./receipt-actions";
import { button, errorText, focusRing } from "./ui";

// 하단 탭 가운데 [+] → 남기는 방법 고르기 S24-0 (Figma 314:3385) → 영수증 사진 넣기 S24-1 (316:3568 처음 · 316:3643 기본)
// 창은 재료 시트(app/item-sheet.tsx)와 같은 방식이다. S24-1에서 [닫기]나 뒤로는 S24-0으로, 바깥을 누르면 모두 닫힌다.

export function AddButton({ className }: { className: string }) {
  const [step, setStep] = useState<AddStep | null>(null);

  // 읽는 화면에서 돌아왔거나, 로그인을 마치고 왔으면 창을 다시 연다
  useEffect(() => {
    let next = takeOpenNext();
    if (new URLSearchParams(window.location.search).get("add") === "receipt") {
      next = "receipt";
      window.history.replaceState(null, "", window.location.pathname);
    }
    // 화면이 다 그려진 다음에 연다
    if (next) window.setTimeout(setStep, 0, next);
    // 창을 연 채 다른 화면으로 갔으면(아이폰의 뒤로 밀기 등) 다시 왔을 때 닫혀 있게 한다
    return () => setStep(null);
  }, []);

  return (
    <>
      <button type="button" aria-label="재료 남기기" aria-haspopup="dialog" onClick={() => setStep("way")} className={className}>
        <Icon name="add" />
      </button>
      {step && <AddSheet step={step} onStep={setStep} onClose={() => setStep(null)} />}
    </>
  );
}

const TITLE: Record<ReceiptState, string> = {
  first: "영수증을 찍어 주세요",
  ready: "영수증을 찍어 주세요",
  login: "로그인하면 영수증으로 남길 수 있어요",
  household: "이름과 가구를 먼저 정해 주세요",
  day: "오늘은 5장을 모두 읽었어요",
  tries: "오늘은 영수증을 더 읽을 수 없어요",
  month: "지금은 영수증을 읽을 수 없어요",
  failed: "연결이 끊겨 확인하지 못했어요",
};

const DESCRIPTION: Partial<Record<ReceiptState, string>> = {
  day: "내일 다시 쓸 수 있어요. 재료를 직접 고를 수도 있어요.",
  tries: "내일 다시 해 주세요. 재료를 직접 고를 수도 있어요.",
  month: "재료를 직접 골라 남겨 주세요.",
  failed: "잠시 뒤 다시 해 주세요.",
};

function AddSheet({
  step,
  onStep,
  onClose,
}: {
  step: AddStep;
  onStep: (step: AddStep) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // 확인하는 동안은 null. S24-0이 열릴 때 미리 확인해 두면 S24-1에서 기다리지 않는다
  const [state, setState] = useState<ReceiptState | null>(null);
  const [agreeing, setAgreeing] = useState(false);
  const [agreeFailed, setAgreeFailed] = useState(false);
  const [tooMany, setTooMany] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  // 화면이 바뀌면 제목으로 초점을 옮긴다. S24-0에서는 확인이 늦게 끝나도 누르던 자리에 그대로 둔다
  const shownState = step === "receipt" ? state : null;
  useEffect(() => {
    title.current?.focus();
  }, [step, shownState]);

  const check = () => receiptState().catch((): ReceiptState => "failed");
  useEffect(() => {
    let shown = true;
    check().then((next) => shown && setState(next));
    return () => {
      shown = false;
    };
  }, []);

  async function agree() {
    setAgreeing(true);
    setAgreeFailed(false);
    const ok = await agreeReceipt().catch(() => false);
    setAgreeing(false);
    if (ok) setState("ready");
    else setAgreeFailed(true);
  }

  function choose(files: File[]) {
    if (files.length === 0) return;
    if (files.length > PHOTO_COUNT_MAX) return setTooMany(true);
    onClose();
    router.push(holdPhotos(files));
  }

  function toWay() {
    setTooMany(false);
    onStep("way");
  }

  const closeButton = (
    <button type="button" onClick={toWay} className={button("secondary", "md", "flex-1")}>
      닫기
    </button>
  );
  const typeLink = (
    <Link href="/items/new" onClick={onClose} className={button("primary", "md", "flex-1")}>
      직접 입력하기
    </Link>
  );

  return (
    <dialog
      ref={ref}
      data-testid="add-sheet"
      aria-labelledby="add-sheet-title"
      onClose={onClose}
      // Esc 와 안드로이드의 뒤로 가기
      onCancel={(e) => {
        if (step !== "receipt" || e.target !== e.currentTarget) return;
        e.preventDefault();
        toWay();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="fixed inset-x-0 top-auto bottom-0 m-0 mx-auto w-full max-w-md overflow-visible bg-transparent p-0 backdrop:bg-overlay"
    >
      <div className="flex max-h-[85dvh] flex-col gap-4 overflow-y-auto rounded-t-20 bg-background-gray-0 px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))] shadow-level-4">
        <span aria-hidden className="h-1 w-10 shrink-0 self-center rounded-full bg-border-gray-300" />
        <h2
          ref={title}
          id="add-sheet-title"
          tabIndex={-1}
          className="text-tutie-2 font-semibold break-keep text-font-gray-900 focus:outline-none"
        >
          {step === "way" ? "어떻게 남길까요?" : TITLE[state ?? "ready"]}
        </h2>

        {step === "way" ? (
          <>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onStep("receipt")}
                className={`flex items-center gap-3 rounded-16 bg-primary-50 p-4 text-left active:bg-primary-100 ${focusRing}`}
              >
                <Method
                  icon="receipt_long"
                  iconClass="bg-primary-800 text-font-w-gray-0"
                  title="영수증으로 한 번에 고르기"
                  description="사진을 찍으면 재료를 찾아 줘요"
                />
              </button>
              <Link
                href="/items/new"
                onClick={onClose}
                className={`flex items-center gap-3 rounded-16 border border-border-gray-200 bg-background-gray-0 p-4 text-left active:bg-background-gray-50 ${focusRing}`}
              >
                <Method
                  icon="edit"
                  iconClass="bg-background-gray-50 text-icon-gray-900"
                  title="직접 입력하기"
                  description="목록에서 고르거나 이름을 적어요"
                />
              </Link>
            </div>
            <button type="button" onClick={() => ref.current?.close()} className={button("secondary", "md", "w-full")}>
              닫기
            </button>
          </>
        ) : state === null || state === "first" || state === "ready" ? (
          <>
            <ul className="flex flex-col gap-3">
              <Tip icon="receipt_long">상품 이름이 다 보이게 찍어 주세요</Tip>
              <Tip icon="add_photo_alternate">길면 나눠 찍어 {PHOTO_COUNT_MAX}장까지 넣을 수 있어요</Tip>
              <Tip icon="visibility_off">카드 번호, 이름, 전화번호는 가려 주세요</Tip>
            </ul>
            {state === "first" ? (
              <>
                <div data-testid="receipt-consent" className="flex flex-col items-start gap-2 rounded-16 bg-background-gray-50 p-4">
                  <p className="text-body-2 text-font-gray-900">
                    영수증 사진을 미국 회사 Anthropic으로 보내 AI가 재료 이름을 읽어요. 그 회사는 보통 30일 안에 지우고, 우리는 사진을 저장하지 않아요.
                  </p>
                  <p className="text-body-2 text-font-gray-700">
                    동의하지 않아도 직접 입력해서 남길 수 있어요.
                  </p>
                  {/* 새 창으로 열어 이 창이 그대로 남게 한다 */}
                  <a
                    href="/privacy"
                    target="_blank"
                    rel="noopener"
                    className={`relative text-body-2 font-semibold text-primary-800 after:absolute after:-inset-3 after:content-[''] ${focusRing}`}
                  >
                    개인정보 처리방침 보기
                  </a>
                </div>
                {agreeFailed && (
                  <p role="alert" className={errorText}>
                    동의를 저장하지 못했어요. 다시 눌러 주세요.
                  </p>
                )}
                <div className="flex gap-2">
                  <button type="button" disabled={agreeing} onClick={agree} className={button("primary", "md", "flex-1")}>
                    동의하고 계속하기
                  </button>
                  {closeButton}
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2" aria-busy={state === null}>
                {tooMany && (
                  <p role="alert" className={errorText}>
                    {PHOTO_COUNT_MAX}장까지만 골라 주세요.
                  </p>
                )}
                {asksCamera() ? (
                  <>
                    <div className="flex gap-2">
                      <PhotoButton camera kind="primary" disabled={state === null} onPick={choose}>
                        사진 찍기
                      </PhotoButton>
                      <PhotoButton kind="tonal" disabled={state === null} onPick={choose}>
                        앨범에서 고르기
                      </PhotoButton>
                    </div>
                    <button
                      type="button"
                      onClick={toWay}
                      className={`flex h-11 w-full items-center justify-center rounded-8 text-body-2 text-primary-800 ${focusRing}`}
                    >
                      닫기
                    </button>
                  </>
                ) : (
                  <div className="flex gap-2">
                    <PhotoButton kind="primary" disabled={state === null} onPick={choose}>
                      사진 넣기
                    </PhotoButton>
                    {closeButton}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            {DESCRIPTION[state] && <p className="text-body-2 text-font-gray-700">{DESCRIPTION[state]}</p>}
            <div data-testid={`receipt-${state}`} className="flex gap-2">
              {state === "login" ? (
                <Link
                  href={`/login?next=${encodeURIComponent(ADD_RECEIPT_PATH)}`}
                  onClick={onClose}
                  className={button("primary", "md", "flex-1")}
                >
                  로그인
                </Link>
              ) : state === "household" ? (
                <Link
                  href={`/welcome?next=${encodeURIComponent(ADD_RECEIPT_PATH)}`}
                  onClick={onClose}
                  className={button("primary", "md", "flex-1 px-2")}
                >
                  이름과 가구 정하기
                </Link>
              ) : state === "failed" ? (
                <button
                  type="button"
                  onClick={() => {
                    setState(null);
                    check().then(setState);
                  }}
                  className={button("primary", "md", "flex-1")}
                >
                  다시 하기
                </button>
              ) : (
                typeLink
              )}
              {closeButton}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function Method({
  icon,
  iconClass,
  title,
  description,
}: {
  icon: string;
  iconClass: string;
  title: string;
  description: string;
}) {
  return (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-12 ${iconClass}`}>
        <Icon name={icon} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body-1 font-semibold break-keep text-font-gray-900">{title}</span>
        <span className="text-body-2 break-keep text-font-gray-700">{description}</span>
      </span>
      <Icon name="chevron_right" className="shrink-0 text-icon-gray-900" />
    </>
  );
}

function Tip({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-body-1 break-keep text-font-gray-900">
      <Icon name={icon} className="shrink-0 text-icon-gray-700" />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  );
}

/** 안드로이드는 사진 고르기에 카메라가 나오지 않는 휴대폰이 있어 버튼을 둘로 나눈다. 아이폰은 하나만 눌러도 찍기와 고르기를 물어본다 */
const asksCamera = () => /Android/i.test(navigator.userAgent);

/** 휴대폰의 카메라나 사진 고르기를 그대로 연다. 앱 안에 카메라 화면을 만들지 않는다 (docs/06 S24) */
function PhotoButton({
  camera = false,
  kind,
  disabled,
  onPick,
  children,
}: {
  camera?: boolean;
  kind: "primary" | "tonal";
  disabled: boolean;
  onPick: (files: File[]) => void;
  children: React.ReactNode;
}) {
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={file}
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        multiple={!camera}
        hidden
        data-testid={camera ? "photo-camera" : "photo-album"}
        onChange={(e) => {
          const picked = [...(e.target.files ?? [])];
          e.target.value = ""; // 같은 사진을 다시 골라도 움직이게
          onPick(picked);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => file.current?.click()}
        className={button(kind, "md", "flex-1 px-2 whitespace-nowrap")}
      >
        {children}
      </button>
    </>
  );
}
