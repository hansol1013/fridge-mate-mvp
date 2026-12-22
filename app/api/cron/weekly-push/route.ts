import { timingSafeEqual } from "node:crypto";
import { countDecideByHousehold, decideMessage, pushReady, sendPush, type Subscription } from "@/lib/push-send";
import { createAdminClient } from "@/lib/supabase/admin";
import { vapidPrivateKey, vapidPublicKey } from "@/lib/vapid";

// 금요일 밤 8시(한국 시간) 알림 (slices.md S15). vercel.json 의 예약 작업이 부른다 (UTC 11:00).
// Vercel 은 예약 작업을 부를 때 "Authorization: Bearer <CRON_SECRET>" 을 붙인다. 맞지 않으면 거절한다.

function authorized(request: Request): boolean {
  // 값에 "CRON_SECRET="·따옴표·공백이 붙어 들어가도 값만 쓴다
  const secret = (process.env.CRON_SECRET ?? "").trim().replace(/^CRON_SECRET=/, "").replace(/^["']|["']$/g, "").trim();
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const supabase = createAdminClient();
  if (!supabase || !pushReady()) {
    // 어느 키가 비었는지 이름만 알려 준다 (값은 보이지 않는다)
    const missing = [
      ...(supabase ? [] : ["SUPABASE_SERVICE_ROLE_KEY"]),
      ...(vapidPublicKey() ? [] : ["NEXT_PUBLIC_VAPID_PUBLIC_KEY"]),
      ...(vapidPrivateKey() ? [] : ["VAPID_PRIVATE_KEY"]),
    ];
    return Response.json({ ok: false, error: "키가 설정되지 않았어요", missing }, { status: 500 });
  }

  // 1) 가구별 곧 기한이 끝나는 재료 수. 0개인 가구는 목록에 없다 → 보내지 않는다
  const counts = await countDecideByHousehold(supabase);
  const householdIds = [...counts.keys()];
  if (householdIds.length === 0) return Response.json({ ok: true, households: 0, sent: 0, removed: 0 });

  // 2) 그 가구 구성원의 모든 구독
  const { data: subs, error } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth, household_id")
    .in("household_id", householdIds)
    .returns<(Subscription & { household_id: string })[]>();
  if (error) return Response.json({ ok: false, error: error.code }, { status: 500 });

  // 확인용: ?dry=1 이면 보내지 않고 몇 곳에 보낼지만 알려 준다 (비밀 값은 똑같이 필요)
  if (new URL(request.url).searchParams.get("dry") === "1") {
    return Response.json({ ok: true, dry: true, households: householdIds.length, subscriptions: subs.length });
  }

  // 3) 보내고, 만료된 구독은 지운다
  let sent = 0;
  let failed = 0;
  const gone: string[] = [];
  await Promise.all(
    subs.map(async (sub) => {
      const { result } = await sendPush(sub, decideMessage(counts.get(sub.household_id) ?? 0));
      if (result === "sent") sent++;
      else if (result === "gone") gone.push(sub.endpoint);
      else failed++;
    }),
  );
  if (gone.length > 0) await supabase.from("push_subscriptions").delete().in("endpoint", gone);

  return Response.json({ ok: true, households: householdIds.length, sent, failed, removed: gone.length });
}
