import { pageMain } from "@/app/ui";
import { PageHeader } from "../components";
import { InviteLinkForm } from "./invite-link-form";

// 초대 링크 넣기 (slices.md S21, Figma S9 링크 넣기 43:1295)
// 받은 초대 링크를 붙여 넣으면 S9 초대 화면(/invite/[token])으로 간다. 로그인 확인은 그 화면이 한다.
export default function InviteLinkPage() {
  return (
    <main className={pageMain}>
      <PageHeader title="초대 링크로 들어가기" back="/" />
      <InviteLinkForm />
    </main>
  );
}
