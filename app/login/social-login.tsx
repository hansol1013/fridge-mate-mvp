"use client";

import { useFormStatus } from "react-dom";
import { startSocialLogin } from "../auth-actions";
import type { SocialProvider } from "@/lib/social-login";

// 카카오·구글 로그인 버튼. 색·심볼·문구는 각 회사의 버튼 규칙을 따른다 (디자인 토큰의 예외).
const BUTTON =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-12 px-4 text-label-l font-semibold disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

const STYLE: Record<SocialProvider, { label: string; className: string }> = {
  kakao: { label: "카카오 로그인", className: "bg-brand-kakao text-black/85" },
  google: {
    label: "Google로 로그인",
    className: "border border-brand-google-border bg-background-gray-0 text-brand-google-text",
  },
};

export function SocialLogin({
  providers,
  next,
  googleExternalUrl,
}: {
  providers: SocialProvider[];
  next: string | null;
  googleExternalUrl: string | null; // 카카오톡 안에서 열렸을 때만: 다른 브라우저로 여는 주소
}) {
  return (
    <div data-testid="social-login" className="flex flex-col gap-2">
      {providers.map((provider) =>
        provider === "google" && googleExternalUrl ? (
          <div key={provider} className="flex flex-col gap-1">
            <a href={googleExternalUrl} className={`${BUTTON} ${STYLE.google.className}`}>
              <Symbol provider="google" />
              {STYLE.google.label}
            </a>
            <p className="text-center text-caption-1 text-font-gray-700">
              구글은 카카오톡 안에서 로그인할 수 없어 다른 브라우저로 열어요.
            </p>
          </div>
        ) : (
          <form key={provider} action={startSocialLogin}>
            <input type="hidden" name="provider" value={provider} />
            {next && <input type="hidden" name="next" value={next} />}
            <SocialButton provider={provider} />
          </form>
        ),
      )}
    </div>
  );
}

function SocialButton({ provider }: { provider: SocialProvider }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${BUTTON} ${STYLE[provider].className}`}>
      <Symbol provider={provider} />
      {STYLE[provider].label}
    </button>
  );
}

function Symbol({ provider }: { provider: SocialProvider }) {
  if (provider === "kakao") {
    return (
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
        <path
          fill="#000"
          d="M9 .6C4.029.6 0 3.713 0 7.552c0 2.388 1.558 4.493 3.932 5.745l-.999 3.648c-.088.322.281.579.564.392l4.377-2.889c.369.036.744.056 1.126.056 4.97 0 9-3.113 9-6.952C18 3.713 13.97.6 9 .6Z"
        />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}
