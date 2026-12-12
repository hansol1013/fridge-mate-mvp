import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAccount } from "@/lib/account";
import { createClient } from "@/lib/supabase/server";
import { LocalNotice } from "../../local-notice";
import { JoinForm } from "./join-form";
import { button, helperText, notice, pageMain, pageTitle, textLink } from "@/app/ui";

// 초대 링크를 연 화면 (slices.md S9)
// ① 로그인 안 함 ② 들어갈까요? ③ 만료 ④ 없는 링크 ⑤ 이미 다른 가구 ⑥ 이미 이 가구 → /
export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <main className={pageMain}>
      <LocalNotice />
      <h1 className={pageTitle}>가구 초대</h1>
      <Suspense fallback={<p className={helperText}>불러오는 중…</p>}>
        <Invite params={params} />
      </Suspense>
    </main>
  );
}

type InviteInfo = {
  status: "ok" | "expired" | "not_found" | "member_here" | "member_other";
  household_name: string | null;
  display_name: string | null;
};

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const account = await getAccount();

  // ① 로그인 안 함 → 로그인 뒤 이 주소로 돌아온다
  if (account.status === "guest") {
    return (
      <div className="flex flex-col gap-3">
        <p data-testid="invite-guest">함께 쓰자는 초대를 받았어요. 로그인하면 들어갈 수 있어요.</p>
        <Link
          href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`}
          className={button("primary")}
        >
          로그인
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("invite_info", { p_token: token }).maybeSingle<InviteInfo>();
  const status = data?.status ?? "not_found";

  // ⑥ 이미 이 가구에 있음
  if (status === "member_here") redirect("/");

  if (status === "ok" && data?.household_name) {
    return (
      <JoinForm
        token={token}
        householdName={data.household_name}
        defaultName={data.display_name ?? ""}
      />
    );
  }

  const message =
    status === "expired"
      ? "링크가 만료됐어요. 초대한 사람에게 새 링크를 받아 주세요." // ③
      : status === "member_other"
        ? "이미 다른 가구에 들어가 있어요. 한 사람은 가구 하나에만 들어갈 수 있어요." // ⑤
        : "없는 초대 링크예요. 링크를 다시 확인해 주세요."; // ④

  return (
    <div className="flex flex-col gap-3">
      <p data-testid="invite-status" className={notice("error")}>
        {message}
      </p>
      <Link href="/" className={`text-center text-body-2 ${textLink}`}>
        처음으로
      </Link>
    </div>
  );
}
