import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { STORAGES, type Storage } from "./local-items";
import { createClient } from "./supabase/server";

export type Account =
  | { status: "guest" }
  | { status: "no-household"; userId: string }
  | {
      status: "member";
      userId: string;
      householdId: string;
      displayName: string;
      /** 마지막으로 고른 보관 구분 (S7) */
      lastStorage: Storage;
      householdName: string;
    };

// 지금 로그인한 사람과 그 사람의 가구. 쿠키를 읽으므로 <Suspense> 안에서만 부른다.
// 한 화면에서 제목·목록·하단 탭이 저마다 불러도 cache() 가 요청마다 한 번만 실제로 확인한다 (2026-12-22 속도).
export const getAccount = cache(async (): Promise<Account> => {
  // 로그인 확인은 만료 시각을 지금 시각과 비교한다. 요청 때마다 계산하라고 Next에 알린다.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { status: "guest" };

  const [{ data: member }, { data: profile }] = await Promise.all([
    supabase
      .from("household_members")
      .select("household_id, households(name)")
      .eq("user_id", userId)
      .maybeSingle<{ household_id: string; households: { name: string } | null }>(),
    supabase.from("profiles").select("display_name, last_storage").eq("id", userId).maybeSingle(),
  ]);

  if (!member?.households || !profile) return { status: "no-household", userId };
  return {
    status: "member",
    userId,
    householdId: member.household_id,
    displayName: profile.display_name,
    lastStorage: (STORAGES as readonly string[]).includes(profile.last_storage)
      ? (profile.last_storage as Storage)
      : "냉장",
    householdName: member.households.name,
  };
});
