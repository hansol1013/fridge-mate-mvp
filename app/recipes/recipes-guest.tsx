import Link from "next/link";
import { EmptyState } from "../components";
import { button } from "../ui";

// 요리 화면 로그인 안 함 (Figma 없음, 2026-12-19 사용자: 살 것과 같은 캐릭터 + 로그인 버튼)
export function RecipesGuest() {
  return (
    <EmptyState
      testId="recipes-guest"
      face="recommend"
      title="로그인하면 쓸 수 있어요"
      description="냉장고 재료로 만들 수 있는 요리를 볼 수 있어요"
      action={
        <Link href="/login" className={button("primary", "md")}>
          로그인
        </Link>
      }
    />
  );
}
