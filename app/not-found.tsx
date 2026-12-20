import Link from "next/link";
import { EmptyState, PageHeader } from "./components";
import { button, pageMain } from "./ui";

// 없는 주소·없는 레시피 (Next.js not-found.tsx). 다른 빈 화면과 같은 모양. [가정] 문구, Figma 없음
export default function NotFound() {
  return (
    <main className={pageMain}>
      <PageHeader title="냉장고 메이트" />
      <EmptyState
        testId="not-found"
        face="soon"
        title="없는 화면이에요"
        description="주소가 바뀌었거나 지워졌어요"
        action={
          <Link href="/" className={button("tonal", "md")}>
            냉장고로
          </Link>
        }
      />
    </main>
  );
}
