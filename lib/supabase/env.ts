// Supabase 주소와 공개 키. 값은 .env.local (배포는 Vercel 환경 변수)에만 둔다.
// 공개 키(publishable/anon)는 브라우저에 보여도 되는 키다. 데이터는 RLS로 막는다.
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 가 없어요 (.env.local 확인)");
  }
  return { url, key };
}
