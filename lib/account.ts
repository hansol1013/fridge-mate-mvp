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

// 로그인한 사람 번호 (없으면 null). 쿠키의 로그인 표를 서버 안에서 확인하므로 DB 를 기다리지 않는다.
const getUserId = cache(async (): Promise<string | null> => {
  // 로그인 확인은 만료 시각을 지금 시각과 비교한다. 요청 때마다 계산하라고 Next에 알린다.
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
});

// 가구 확인(getAccount)을 기다리는 동안 화면 데이터도 같이 불러 둔다 (2026-12-23 속도: DB 를 두 번 차례로 기다리지 않게).
// load 는 RLS 가 내 가구 것만 돌려주는 읽기여야 한다. 결과는 getAccount() 가 member 일 때만 쓴다.
// 로그인 전이면 불러오지 않는다. 실패는 결과를 await 하는 곳에서 알 수 있다.
export function preload<T>(load: () => Promise<T>): Promise<T> {
  const result = getUserId().then((userId) => {
    if (!userId) throw new Error("로그인하지 않았어요");
    return load();
  });
  result.catch(() => undefined); // 쓰지 않고 끝나는 화면(로그인 전, 가구 없음)에서 오류로 남지 않게
  return result;
}

// 지금 로그인한 사람과 그 사람의 가구. 쿠키를 읽으므로 <Suspense> 안에서만 부른다.
// 한 화면에서 제목·목록·하단 탭이 저마다 불러도 cache() 가 요청마다 한 번만 실제로 확인한다 (2026-12-22 속도).
export const getAccount = cache(async (): Promise<Account> => {
  const userId = await getUserId();
  if (!userId) return { status: "guest" };
  const supabase = await createClient();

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
