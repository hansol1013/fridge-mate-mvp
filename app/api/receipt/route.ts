import { receiptOpen } from "@/lib/receipt-open";
import { photoType, readReceipt, receiptReady } from "@/lib/receipt-read";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// 영수증 사진 한 장을 받아 산 물건 이름을 돌려준다 (slices.md S24 ②). 냉장고에는 아무것도 남기지 않는다.
// 보내는 것: 사진 파일 그대로 (POST 본문). 받는 것: { receipt } 또는 { error }
//   login 로그인 필요 · household 가구 없음 · consent 동의 전 · day 오늘 5장을 다 씀 · tries 실패가 되풀이되어 오늘은 멈춤 · month 이번 달 한도
//   photo 사진이 아니거나 너무 큼 · unreadable 못 읽음 · failed 우리 쪽 문제 (photo·failed 는 오늘 횟수에서 빼지 않는다)

export const maxDuration = 60;

// Vercel 이 받는 크기(4.5MB)보다 조금 작게. 화면에서 사진을 줄여서 보낸다
const PHOTO_MAX = 4_000_000;

const STATUS = { login: 401, household: 403, consent: 403, day: 429, tries: 429, month: 429, photo: 400, unreadable: 422, failed: 502 };

function fail(error: keyof typeof STATUS) {
  return Response.json({ error }, { status: STATUS[error] });
}

export async function POST(request: Request) {
  if (!receiptOpen()) return new Response("Not Found", { status: 404 });
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return fail("login");

  if (Number(request.headers.get("content-length") ?? 0) > PHOTO_MAX) return fail("photo");
  // 보내다가 끊기면 빈 사진으로 본다
  const photo = Buffer.from(await request.arrayBuffer().catch(() => new ArrayBuffer(0)));
  const type = photo.length <= PHOTO_MAX ? photoType(photo) : null;
  if (!type) return fail("photo");

  const admin = createAdminClient();
  if (!admin || !receiptReady()) {
    console.error("receipt keys missing", { admin: !!admin, ai: receiptReady() });
    return fail("failed");
  }

  // 한도를 확인하고 요금을 먼저 잡아 둔 다음에만 AI 로 보낸다
  const { data: start, error } = await admin.rpc("start_receipt_read", { p_user: userId });
  if (error || !start) {
    console.error("start_receipt_read failed", { code: error?.code });
    return fail("failed");
  }
  if (start.block) return fail(start.block);

  const result = await readReceipt(photo, type);
  const { error: finishError } = await admin.rpc("finish_receipt_read", {
    p_id: start.id,
    p_cost: result.won,
    p_counted: result.status === "ok" || result.status === "unreadable",
  });
  // 적지 못하면 잡아 둔 요금(130원)과 횟수가 그대로 남는다. 한도를 넘는 일은 없다
  if (finishError) console.error("finish_receipt_read failed", { code: finishError.code });

  if (result.status !== "ok") return fail(result.status);
  return Response.json({ receipt: result.receipt }, { headers: { "Cache-Control": "no-store" } });
}
