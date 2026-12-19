import { EmptyState } from "../components";
import { button } from "../ui";

/** 불러오기 실패 ([가정] 문구, Figma 없음) */
export function LoadError({ href }: { href: string }) {
  return (
    <EmptyState
      testId="recipes-error"
      title="레시피를 불러오지 못했어요"
      description="잠시 뒤 다시 시도해 주세요"
      action={
        <a href={href} className={button("secondary", "md")}>
          다시 시도
        </a>
      }
    />
  );
}
