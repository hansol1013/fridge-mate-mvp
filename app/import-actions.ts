"use server";

import { refresh } from "next/cache";
import { STORAGES, type Storage } from "@/lib/local-items";
import { createClient } from "@/lib/supabase/server";

export type ImportResult = { ok: true; count: number } | { ok: false };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_ITEMS = 300;

function str(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}
function isoOrNull(v: unknown): string | null {
  const s = str(v);
  return s && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null;
}
function dateOrNull(v: unknown): string | null {
  const s = str(v);
  return s && DATE_RE.test(s) ? s : null;
}

// 로그인 전 휴대폰 재료를 내 가구로 한 번에 옮긴다 (slices.md S6)
//  - 가구(household_id)는 화면에서 받지 않고 서버가 DB에서 찾는다
//  - 남긴 사람·정한 사람·끝낸 사람 = 나
//  - 같은 local_id 가 이미 있으면 건너뛴다 (두 번 보내도 한 줄)
export async function importLocalItems(raw: unknown): Promise<ImportResult> {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_ITEMS) return { ok: false };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { ok: false };

  const { data: member } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (!member) return { ok: false };

  const rows = [];
  for (const entry of raw as Record<string, unknown>[]) {
    const localId = str(entry?.local_id);
    const name = str(entry?.name)?.trim() ?? "";
    const storage = str(entry?.storage);
    if (!localId || localId.length > 64 || !name || name.length > 50) continue;
    if (!storage || !(STORAGES as readonly string[]).includes(storage)) continue;

    let decision = entry.decision === "use" || entry.decision === "discard" ? entry.decision : null;
    let decidedAt = decision ? isoOrNull(entry.decided_at) ?? new Date().toISOString() : null;
    const useBy = decision === "use" ? dateOrNull(entry.use_by) : null;
    if (decision === "use" && !useBy) {
      decision = null;
      decidedAt = null;
    }
    // 끝냄은 정한 재료에만 있다 (DB 규칙과 같게, 하나라도 어긋나면 전체 옮기기가 실패하므로)
    const doneAt = decision ? isoOrNull(entry.done_at) : null;

    rows.push({
      household_id: member.household_id,
      local_id: localId,
      name,
      storage: storage as Storage,
      expires_on: dateOrNull(entry.expires_on),
      created_by: userId,
      created_at: isoOrNull(entry.created_at) ?? new Date().toISOString(),
      decision,
      decided_by: decision ? userId : null,
      decided_at: decidedAt,
      use_by: useBy,
      done_at: doneAt,
      done_by: doneAt ? userId : null,
    });
  }
  if (rows.length === 0) return { ok: false };

  const { error } = await supabase
    .from("items")
    .upsert(rows, { onConflict: "household_id,local_id", ignoreDuplicates: true });
  if (error) {
    console.error("importLocalItems failed", { code: error.code });
    return { ok: false };
  }

  refresh();
  return { ok: true, count: rows.length };
}
