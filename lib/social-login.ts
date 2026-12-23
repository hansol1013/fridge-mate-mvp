import "server-only";
import { cacheLife } from "next/cache";
import { supabaseEnv } from "./supabase/env";

// 카카오·구글 로그인 (decisions.md D2, 2026-12-22 사용자)
export type SocialProvider = "kakao" | "google";
export type LoginError = "link" | "cancel" | "email" | "social";

export function isSocialProvider(value: unknown): value is SocialProvider {
  return value === "kakao" || value === "google";
}

/**
 * Supabase 에서 켜 둔 로그인만 알려 준다. 켜기 전에는 버튼을 보여 주지 않는다. 확인하지 못하면 이메일만 쓴다.
 * 거의 바뀌지 않아서 한 시간 기억한다 (2026-12-23 속도). 확인하지 못한 결과는 기억하지 않는다.
 */
export async function enabledSocialProviders(): Promise<SocialProvider[]> {
  "use cache";
  try {
    const { url, key } = supabaseEnv();
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) throw new Error(`settings ${response.status}`);
    const { external } = (await response.json()) as { external?: Record<string, boolean> };
    cacheLife("hours");
    return (["kakao", "google"] as const).filter((provider) => external?.[provider] === true);
  } catch {
    cacheLife({ stale: 0, revalidate: 0, expire: 1 });
    return [];
  }
}

/** 카카오톡 안에서 열린 화면인지. 구글은 앱 안 브라우저의 로그인을 막는다. */
export function isKakaoTalkBrowser(userAgent: string | null): boolean {
  return /KAKAOTALK/i.test(userAgent ?? "");
}

/** 카카오·구글에서 로그인하지 못하고 돌아온 이유 */
export function socialErrorReason(error: string | null, description: string | null): LoginError {
  if (error === "access_denied") return "cancel";
  if (/email/i.test(description ?? "")) return "email";
  return "social";
}

export function loginErrorPath(error: LoginError, next: string | null): string {
  const params = new URLSearchParams({ error });
  if (next) params.set("next", next);
  return `/login?${params}`;
}
