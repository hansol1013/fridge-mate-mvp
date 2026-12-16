import "server-only";

// 알림용 키 읽기 (slices.md S10·S15). 값은 .env.local · Vercel 환경 변수에만 있다.
// 요청 때 읽는다(이름을 나눠 써서 빌드 때 코드에 박히지 않게 한다).
// 값에 "이름=", 따옴표, 줄바꿈, 다른 줄이 섞여 붙어 있어도 키 모양인 부분만 골라 쓴다.

function env(...parts: string[]): string {
  return process.env[parts.join("_")] ?? "";
}

function pick(raw: string, bytes: number, check?: (b: Buffer) => boolean): string | null {
  for (const token of raw.match(/[A-Za-z0-9_-]{40,}/g) ?? []) {
    const decoded = Buffer.from(token, "base64url");
    if (decoded.length === bytes && (!check || check(decoded))) return token;
  }
  return null;
}

/** 공개 키 (65바이트, 04로 시작). 화면으로 넘겨도 된다 */
export function vapidPublicKey(): string | null {
  return pick(env("NEXT", "PUBLIC", "VAPID", "PUBLIC", "KEY"), 65, (b) => b[0] === 4);
}

/** 비밀 키 (32바이트). 서버에서만 쓴다 */
export function vapidPrivateKey(): string | null {
  return pick(env("VAPID", "PRIVATE", "KEY"), 32);
}
