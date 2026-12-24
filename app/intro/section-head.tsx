import { Icon } from "../components";
import { delay } from "./delay";

/** 칸 머리: 아이콘 + 작은 글씨 → 두 줄 제목(둘째 줄 강조색) → 설명 (스토리보드 "공통 작은 글씨·공통 글자") */
export function SectionHead({
  id,
  icon,
  label,
  title,
  accent,
  dark = false,
  align = "center",
  children,
}: {
  id: string;
  icon: string;
  label: string;
  title: string;
  accent?: string;
  dark?: boolean;
  align?: "center" | "left";
  children?: React.ReactNode;
}) {
  const accentColor = dark ? "text-primary-200" : "text-primary-800";
  return (
    <div className={`flex flex-col gap-2 ${align === "center" ? "items-center text-center" : "items-start"}`}>
      <p data-reveal="up" className={`flex items-center gap-2 text-label-l font-semibold ${accentColor}`}>
        <Icon name={icon} size={20} className="lg:hidden!" />
        <Icon name={icon} className="hidden! lg:inline-block!" />
        {label}
      </p>
      <h2
        id={id}
        className={`text-heading-4 font-semibold lg:text-heading-1 ${dark ? "text-font-w-gray-0" : "text-font-gray-900"}`}
      >
        <span data-reveal="up" style={delay(80)} className="inline-block">
          {title}
        </span>
        {accent && (
          <>
            <br />
            <span data-reveal="up" style={delay(180)} className={`inline-block ${accentColor}`}>
              {accent}
            </span>
          </>
        )}
      </h2>
      {children && (
        <p
          data-reveal="up"
          style={delay(280)}
          className={`text-body-1 lg:mt-2 lg:text-tutie-3 ${dark ? "text-font-w-gray-300" : "text-font-gray-700"}`}
        >
          {children}
        </p>
      )}
    </div>
  );
}

/** 랜딩 공통 폭: PC 내용 1280, 1023 이하는 한 줄 */
export const container = "mx-auto w-full max-w-2xl px-4 lg:max-w-[1344px] lg:px-8";
