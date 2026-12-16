import "server-only";
import { createClient } from "@supabase/supabase-js";

// 관리자(서버 전용) 연결: RLS 를 건너뛰어 모든 가구를 읽는다.
// 금요일 밤 알림 예약 작업(slices.md S15)에서만 쓴다. 화면이나 사용자 요청에서는 쓰지 않는다.
// 키(SUPABASE_SERVICE_ROLE_KEY)는 .env.local · Vercel 환경 변수에만 두고 브라우저로 보내지 않는다.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
