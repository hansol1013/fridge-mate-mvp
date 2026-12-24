import Link from "next/link";
import Image from "next/image";
import { dDay } from "@/lib/dates";
import { button } from "./ui";

// Figma 디자인(02 Components)을 코드로 옮긴 공통 부품.
// 값은 globals.css 토큰만 쓴다. 서버 화면·브라우저 화면 어디서나 쓸 수 있다.

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700";

/** 아이콘 (Material Symbols Rounded). 꾸밈이라 화면 읽기에서는 숨긴다. */
export function Icon({
  name,
  fill = false,
  size = 24,
  className = "",
}: {
  name: string;
  fill?: boolean;
  size?: 20 | 24 | 40 | 48;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`icon ${fill ? "icon-fill" : ""} ${className}`}
      style={{ fontSize: size, width: size, height: size }}
    >
      {name}
    </span>
  );
}

/** 캐릭터 메이의 표정 (Figma Logo/Mascot 58:70) */
export type MascotFace = "default" | "fresh" | "recommend" | "soon";

export function Mascot({ face = "default", size = 96 }: { face?: MascotFace; size?: 40 | 64 | 96 | 120 | 136 }) {
  return <Image src={`/may/${face}.webp`} alt="" width={size} height={size} unoptimized priority />;
}

/** 헤더 64. 큰 제목형(뒤로 없음) / 뒤로형 / 닫기형 */
export function PageHeader({
  title,
  back,
  close,
  right,
}: {
  title: string;
  back?: string; // 뒤로 갈 주소
  close?: string; // 닫고 갈 주소
  right?: React.ReactNode;
}) {
  const nav = back ?? close;
  return (
    <header className="flex h-header shrink-0 items-center gap-1 px-4">
      {nav && (
        <Link
          href={nav}
          aria-label={back ? "뒤로" : "닫기"}
          className={`-ml-3 flex h-11 w-11 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
        >
          <Icon name={back ? "arrow_back_ios_new" : "close"} />
        </Link>
      )}
      <h1
        className={`min-w-0 flex-1 truncate font-semibold text-font-gray-900 ${
          nav ? "text-tutie-3" : "text-tutie-1"
        }`}
      >
        {title}
      </h1>
      {right}
    </header>
  );
}

/** 헤더 오른쪽 검색 아이콘 (S2·S19 → S18). 살 것에서 가면 담은 뒤 살 것으로 돌아온다 */
export function SearchLink({ from }: { from?: "shopping" }) {
  return (
    <Link
      href={from ? `/search?from=${from}` : "/search"}
      aria-label="검색"
      className={`-mr-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-8 text-icon-gray-900 ${focusRing}`}
    >
      <Icon name="search" />
    </Link>
  );
}

/** 빈 화면 (Figma Empty state 72:442). face 가 없으면 그림 없음 변형 */
export function EmptyState({
  face,
  title,
  description,
  action,
  testId,
}: {
  face?: MascotFace;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  testId?: string;
}) {
  return (
    <div data-testid={testId} className="flex flex-col items-center gap-3 px-4 pt-12 text-center">
      {face && <Mascot face={face} />}
      <div className="flex flex-col gap-1">
        <p className="text-tutie-3 font-semibold text-font-gray-900">{title}</p>
        {description && <p className="text-body-2 text-font-gray-700">{description}</p>}
      </div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** 입구 화면 소개 (S5-3 첫 설정 · S9 초대 받기): 캐릭터 64 + 제목 + 설명, 캐릭터와 제목 사이 12 */
export function IntroBlock({
  title,
  children,
  level = 2,
}: {
  title?: string; // 없으면 캐릭터 + 설명만 (제목이 헤더에 있는 S5-3)
  children?: React.ReactNode;
  level?: 1 | 2; // 헤더가 없는 화면(S5-3)은 1
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="flex flex-col items-start gap-3">
      <Mascot size={64} />
      <div className="flex flex-col gap-1">
        {title && <Heading className="text-tutie-1 font-semibold text-font-gray-900">{title}</Heading>}
        {children && <p className="text-body-2 text-font-gray-700">{children}</p>}
      </div>
    </div>
  );
}

/** 큰 제목 + 설명 (Figma S5-2 로그인·S9 옮길까요?·S10 알림 받기). 캐릭터 없음 */
export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-heading-4 font-semibold text-font-gray-900">{title}</h2>
      {children && <p className="text-body-1 text-font-gray-700">{children}</p>}
    </div>
  );
}

/** 연한 회색 상자: 미리 보기·남은 것 요약 (Figma surface-subtle, 라운드 12, 안쪽 16) */
export function InfoBox({ children, testId }: { children: React.ReactNode; testId?: string }) {
  return (
    <div data-testid={testId} className="flex flex-col gap-2 rounded-12 bg-background-gray-50 p-4">
      {children}
    </div>
  );
}

/** 번호가 붙은 순서 안내 (Figma S10 steps) */
export function StepList({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col gap-4">
      {steps.map((step, i) => (
        <li key={step} className="flex items-start gap-3">
          <span
            aria-hidden
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-20 bg-primary-50 text-label-s font-medium text-primary-800"
          >
            {i + 1}
          </span>
          <span className="min-w-0 flex-1 text-body-1 text-font-gray-900">{step}</span>
        </li>
      ))}
    </ol>
  );
}

/** 구역 제목 + 개수 (Section header) */
export function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <div className="flex items-baseline gap-2">
      <h2 className="min-w-0 text-tutie-3 font-semibold text-font-gray-900 [overflow-wrap:anywhere]">{title}</h2>
      {count !== undefined && <span className="text-label-m font-semibold text-font-gray-700">{count}</span>}
    </div>
  );
}

/** 남은 날 (D-day label). 색만으로 전하지 않고 글자로 */
export function DDay({ expiresOn, today }: { expiresOn: string | null; today: string }) {
  const { text, tone } = dDay(expiresOn, today);
  const color =
    tone === "expired"
      ? "text-system-red"
      : tone === "soon"
        ? "font-semibold text-font-gray-900"
        : "text-font-gray-700";
  return <span className={`text-body-2 ${color}`}>{text}</span>;
}

/** 하단 고정 버튼 자리 (Bottom CTA). 하단 탭이 없는 화면에서만 */
export function BottomCta({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-auto flex flex-col gap-2 bg-background-gray-0 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-level-1">
      {children}
    </div>
  );
}

/** 화면 몸통: 좌우 16, 아래 여백 */
export function PageBody({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex flex-1 flex-col gap-6 px-4 pt-2 pb-8 ${className}`}>{children}</div>;
}

/** 확인 모달 (Confirm modal). 열려 있을 때만 그린다 */
export function ConfirmModal({
  title,
  description,
  children,
  testId,
}: {
  title: string;
  description: string;
  children: React.ReactNode; // 버튼 두 개 (secondary + danger)
  testId?: string;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-overlay px-6">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        data-testid={testId}
        className="flex w-full max-w-sm flex-col gap-6 rounded-16 bg-background-gray-0 p-6 shadow-level-4"
      >
        <div className="flex flex-col gap-2">
          <p id="confirm-title" className="text-tutie-2 font-semibold text-font-gray-900">
            {title}
          </p>
          <p className="text-body-2 text-font-gray-700">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </div>
  );
}

/**
 * 로딩 자리 (디자인 07 Skeleton, slices.md 공통 규칙 2026-12-19): "불러오는 중…" 글자 대신 쓴다.
 * 바탕 surface-muted(gray-100), 라운드 8, 깜빡임 — 움직임 줄이기 설정이면 멈춘다.
 *  - cards: 냉장고 재료 카드 2열 모양
 *  - rows: 한 줄 목록 모양 (살 것·요리·우리 집 등)
 *  - form: 제목 + 입력칸 모양 (로그인·첫 설정·고치기 등)
 */
export function Skeleton({ kind = "rows", count = 4 }: { kind?: "cards" | "rows" | "form"; count?: number }) {
  const bar = "rounded-8 bg-background-gray-100 motion-safe:animate-pulse";
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <div role="status" aria-label="불러오는 중" data-testid="skeleton" className="flex w-full flex-col gap-3">
      {kind === "cards" && (
        <>
          <div className={`h-5 w-32 ${bar}`} />
          <div className="grid grid-cols-2 gap-3">
            {items.map((i) => (
              <div key={i} className="flex flex-col gap-2 rounded-16 border border-border-gray-100 p-4">
                <div className={`h-10 w-10 ${bar}`} />
                <div className={`h-4 w-20 ${bar}`} />
                <div className={`h-4 w-14 ${bar}`} />
              </div>
            ))}
          </div>
        </>
      )}
      {kind === "rows" &&
        items.map((i) => (
          <div key={i} className="flex min-h-14 flex-col justify-center gap-2 py-2">
            <div className={`h-4 w-2/5 ${bar}`} />
            <div className={`h-3 w-3/5 ${bar}`} />
          </div>
        ))}
      {kind === "form" && (
        <>
          <div className={`h-7 w-3/5 ${bar}`} />
          <div className={`h-4 w-4/5 ${bar}`} />
          {items.slice(0, Math.min(count, 3)).map((i) => (
            <div key={i} className={`h-12 w-full ${bar}`} />
          ))}
        </>
      )}
      <span className="sr-only">불러오는 중</span>
    </div>
  );
}

/** 빈 화면 버튼 (디자인 07 Empty state: tonal md 1개) */
function EmptyStateLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={button("tonal", "md")}>
      {children}
    </Link>
  );
}

/** 로그인 뒤에만 쓰는 화면의 로그인 안 함 상태 (모든 화면 같은 모양 · 버튼 tonal) */
export function LoginNeeded({
  testId,
  face = "default",
  title = "로그인하면 쓸 수 있어요",
  description,
}: {
  testId?: string;
  face?: MascotFace;
  title?: string;
  description: string;
}) {
  return (
    <EmptyState
      testId={testId}
      face={face}
      title={title}
      description={description}
      action={<EmptyStateLink href="/login">로그인</EmptyStateLink>}
    />
  );
}

/** 로그인했지만 가구가 없는 사람 (가구에서 나갔거나 내보내짐). 우리 집·알림 화면과 같은 문구 */
export function NeedHousehold({ testId = "need-household" }: { testId?: string }) {
  return (
    <EmptyState
      testId={testId}
      face="default"
      title="이름과 가구를 먼저 정해 주세요"
      action={<EmptyStateLink href="/welcome">이름과 가구 정하기</EmptyStateLink>}
    />
  );
}
