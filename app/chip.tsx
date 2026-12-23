import { Icon } from "./components";
import { chipSingle } from "./ui";

/**
 * 칩 버튼 (Figma Chip single). 고르면 진한 테두리·연회색 바탕에 앞에 체크가 붙는다.
 * selected 를 주지 않으면 고르는 칩이 아니라 누르는 칩이다(최근 검색어).
 */
export function Chip({ selected, onClick, children }: { selected?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={chipSingle(!!selected)}>
      {selected && <Icon name="check" size={20} />}
      {children}
    </button>
  );
}
