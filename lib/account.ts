import "server-only";
import { connection } from "next/server";
import { createClient } from "./supabase/server";

export type Account =
  | { status: "guest" }
  | { status: "no-household"; userId: string }
  | { status: "member"; userId: string; displayName: string; householdName: string };

// 지금 로그인한 사람과 그 사람의 가구. 쿠키를 읽으므로 <Suspense> 안에서만 부른다.
export async function getAccount(): Promise<Account> {
  // 로그인 확인은 만료 시각을 지금 시각과 비교한다. 요청 때마다 계산하라고 Next에 알린다.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { status: "guest" };

  const [{ data: member }, { data: profile }] = await Promise.all([
    supabase
      .from("household_members")
      .select("households(name)")
      .eq("user_id", userId)
      .maybeSingle<{ households: { name: string } | null }>(),
    supabase.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
  ]);

  if (!member?.households || !profile) return { status: "no-household", userId };
  return {
    status: "member",
    userId,
    displayName: profile.display_name,
    householdName: member.households.name,
  };
}
