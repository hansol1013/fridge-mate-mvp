import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/server";

// 메일의 로그인 링크가 돌아오는 곳.
// 링크의 코드를 로그인 상태로 바꾸고, 가구가 없으면 /welcome, 있으면 / 로 보낸다.
// 초대 링크에서 로그인했으면(next=/invite/…) 그 주소로 돌려보낸다. /welcome 은 건너뛴다 (S9).
//  - code: Supabase 기본 메일 (링크를 요청한 그 브라우저에서 열어야 한다)
//  - token_hash: 메일 템플릿을 바꾼 경우 (다른 브라우저에서 열어도 된다)
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }
  if (!ok) {
    return NextResponse.redirect(new URL("/login?error=link", origin));
  }

  const next = safeNextPath(searchParams.get("next"));
  if (next) {
    return NextResponse.redirect(new URL(next, origin));
  }

  const { data } = await supabase.auth.getClaims();
  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", data?.claims?.sub ?? "")
    .maybeSingle();

  return NextResponse.redirect(new URL(member ? "/" : "/welcome", origin));
}
