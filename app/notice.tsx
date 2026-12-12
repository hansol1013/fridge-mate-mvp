import { NOTICE_SYMBOL, notice, noticeMark } from "./ui";

type Tone = "info" | "success" | "warning" | "error";

// 알림 상자: 색과 함께 앞에 표시(i, ✓, !)를 붙여 색만으로 뜻을 전하지 않는다.
export function Notice({
  tone,
  children,
  action,
  testId,
}: {
  tone: Tone;
  children: React.ReactNode;
  action?: React.ReactNode; // 오른쪽 버튼 (예: 다시 시도)
  testId?: string;
}) {
  return (
    <div data-testid={testId} role={tone === "error" ? "alert" : "status"} className={notice(tone)}>
      <span aria-hidden className={noticeMark(tone)}>
        {NOTICE_SYMBOL[tone]}
      </span>
      <span className="flex-1">{children}</span>
      {action}
    </div>
  );
}
