"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// 초대 링크 만들기 (slices.md S8, decisions.md D4)
//  - 추측할 수 없는 토큰 (32바이트 무작위)
//  - 만료는 DB가 정한다 (7일 뒤)
//  - 살아 있는 링크가 이미 있으면 새로 만들지 않는다
export async function createInvite(): Promise<boolean> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return false;

  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return false;

  const { data: alive } = await supabase
    .from("household_invites")
    .select("id")
    .eq("household_id", member.household_id)
    .gt("expires_at", new Date().toISOString())
    .limit(1)
    .maybeSingle();

  if (!alive) {
    const { error } = await supabase.from("household_invites").insert({
      household_id: member.household_id,
      token: randomBytes(32).toString("base64url"),
      created_by: userId,
    });
    if (error) {
      console.error("createInvite failed", { code: error.code });
      return false;
    }
  }
  refresh();
  return true;
}
