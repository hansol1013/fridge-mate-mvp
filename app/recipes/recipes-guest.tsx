import { LoginNeeded } from "../components";

// 요리 화면 로그인 안 함 (Figma 없음, 2026-12-19 사용자: 살 것과 같은 캐릭터 + 로그인 버튼)
// 2026-12-20: 모든 로그인 안내와 같은 모양(버튼 tonal)으로
export function RecipesGuest() {
  return (
    <LoginNeeded
      testId="recipes-guest"
      face="recommend"
      description="냉장고 재료로 만들 수 있는 요리를 볼 수 있어요"
    />
  );
}
