import { helperText } from "./ui";

/** 설정 행 + 켜기/끄기 스위치 (Figma Settings row / Trailing=Switch). 켜짐·꺼짐을 글자로도 보여 준다 */
export function ToggleRow({
  id,
  label,
  on,
  checking = false,
  disabled = false,
  onToggle,
}: {
  id: string;
  label: string;
  on: boolean;
  checking?: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex min-h-[50px] items-center justify-between gap-3">
      <span id={id} className="text-body-1 text-font-gray-900">
        {label}
      </span>
      <span className="flex items-center gap-2">
        <span className={helperText}>{checking ? "" : on ? "켜짐" : "꺼짐"}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={id}
          disabled={disabled}
          onClick={onToggle}
          className={`relative h-7 w-12 rounded-20 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 disabled:opacity-50 ${
            on ? "bg-primary-800" : "bg-gray-300"
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-20 bg-background-gray-0 shadow transition-all ${
              on ? "left-[22px]" : "left-0.5"
            }`}
          />
        </button>
      </span>
    </div>
  );
}
