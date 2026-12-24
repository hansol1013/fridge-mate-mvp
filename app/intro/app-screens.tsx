import Image from "next/image";
import { itemIcon } from "@/lib/item-emoji";
import type { Storage } from "@/lib/local-items";
import { Icon } from "../components";
import { IngredientThumb } from "../ingredient-thumb";
import { badge, button, card, chipSingle, ingredientCard } from "../ui";

// 랜딩(/intro) 휴대폰 속 앱 화면. 지금 앱의 글자·모양을 그대로 작게 다시 그린다 (앱 화면이 바뀌면 여기도 고친다).
// 이름(지은·민수)과 재료·날짜는 보기용 예시다. 그림이라 눌리지 않고 화면 읽기에서도 뺀다(PhoneFrame).

/** 375 폭으로 그린 화면을 zoom 으로 줄인다 (transform 과 달리 글자가 흐려지지 않는다) */
export function PhoneFrame({
  tone = "dark",
  className = "",
  reveal = false,
  children,
}: {
  tone?: "dark" | "light";
  /** 스크롤해서 들어올 때 아래에서 올라온다 */
  reveal?: boolean;
  /** [--z:0.8] 처럼 줄이는 비율을 정한다 */
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      aria-hidden="true"
      inert
      data-reveal={reveal ? "phone" : undefined}
      className={`w-fit shrink-0 rounded-[44px] p-1.5 text-left select-none ${tone === "dark" ? "bg-gray-900" : "bg-gray-300"} ${className}`}
    >
      <div className="overflow-hidden rounded-[38px] bg-background-gray-0">
        <div className="relative flex h-[740px] w-[375px] flex-col overflow-hidden pt-6 [zoom:var(--z)]">{children}</div>
      </div>
    </div>
  );
}

/** 누르는 손가락 자리. 누르는 것 한가운데에 커졌다 사라진다 (부모는 relative) */
function Tap({ on }: { on: boolean }) {
  return (
    <span
      className={`pointer-events-none absolute top-1/2 left-1/2 z-10 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gray-900/25 ring-2 ring-background-gray-0 transition-all duration-300 ${
        on ? "scale-100 opacity-100" : "scale-50 opacity-0"
      }`}
    />
  );
}

function Header({ title, back, search }: { title: string; back?: boolean; search?: boolean }) {
  return (
    <div className="flex h-header shrink-0 items-center gap-2 px-4">
      {back && <Icon name="arrow_back_ios_new" className="text-icon-gray-900" />}
      <span className={`min-w-0 flex-1 truncate font-semibold text-font-gray-900 ${back ? "text-tutie-3" : "text-tutie-1"}`}>{title}</span>
      {search && <Icon name="search" className="text-icon-gray-900" />}
    </div>
  );
}

function Title({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <p className="flex items-baseline gap-2 text-tutie-3 font-semibold text-font-gray-900">
      {children}
      {count !== undefined && <span className="text-label-m text-font-gray-700">{count}</span>}
    </p>
  );
}

/** 남은 날: 7일 안은 굵게 (앱 DDay 와 같다) */
function Days({ n }: { n: number }) {
  return <span className={`text-body-2 ${n <= 7 ? "font-semibold text-font-gray-900" : "text-font-gray-700"}`}>D-{n}</span>;
}

function Check({ on }: { on: boolean }) {
  return (
    <span
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-4 border-2 transition-colors duration-200 ${
        on ? "border-primary-800 bg-primary-800 text-font-w-gray-0" : "border-border-gray-300 bg-background-gray-0"
      }`}
    >
      {on && <Icon name="check" size={20} />}
    </span>
  );
}

/* ---------- 곧 기한이 끝나요 (S3) ---------- */

/**
 * 치우기 전·뒤를 언제 보일지.
 *  - before / after: 정해진 장면
 *  - stage-before: 스크롤 장면에서만 "전", 멈춘 장면에서는 "뒤" (서버가 그린 첫 모습부터 맞게 CSS로 가른다)
 */
export type Result = "before" | "after" | "stage-before";
const SHOW: Record<Result, { before: string; after: string }> = {
  before: { before: "flex", after: "hidden" },
  after: { before: "hidden", after: "flex" },
  "stage-before": { before: "hidden stage:flex", after: "flex stage:hidden" },
};

function ClearButtons({ result, tap }: { result: Result; tap: boolean }) {
  return (
    <>
      <span className={`shrink-0 gap-2 ${SHOW[result].before}`}>
        <span className={button("secondary", "sm")}>버렸어요</span>
        <span className={button("tonal", "sm", `relative ${tap ? "bg-primary-100" : ""}`)}>
          다 썼어요
          <Tap on={tap} />
        </span>
      </span>
      <span
        className={`h-9 shrink-0 items-center rounded-8 bg-primary-50 px-3 text-label-m font-semibold text-primary-800 ${SHOW[result].after}`}
      >
        다 썼어요
      </span>
    </>
  );
}

function ClearedBy({ result }: { result: Result }) {
  return (
    <span className="text-body-2 text-font-gray-700">
      <span className={SHOW[result].before}>지은이 12월 18일에 남김</span>
      <span className={SHOW[result].after}>지은이 방금 치움</span>
    </span>
  );
}

const SOON: { name: string; storage: Storage; days: number }[] = [
  { name: "두부", storage: "냉장", days: 2 },
  { name: "우유", storage: "냉장", days: 4 },
  { name: "애호박", storage: "신선", days: 5 },
];

export function ExpiringScreen({ result, tap = false }: { result: Result; tap?: boolean }) {
  return (
    <>
      <Header title="곧 기한이 끝나요" back />
      <div className="flex flex-col gap-2 px-4 pt-2">
        <p className="text-body-2 text-font-gray-700">유통기한이 7일 안 남은 재료예요</p>
        <div className="flex flex-col">
          {SOON.map((item, i) => {
            const rowResult = i === 0 ? result : "before";
            return (
              <div key={item.name} className="flex min-h-14 items-center justify-between gap-3 py-3">
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex items-center gap-2 text-body-1 font-semibold text-font-gray-900">
                    {item.name}
                    <span className={badge}>{item.storage}</span>
                    <Days n={item.days} />
                  </span>
                  <ClearedBy result={rowResult} />
                </span>
                <ClearButtons result={rowResult} tap={i === 0 && tap} />
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** 첫 화면에서 튀어나온 확대 카드 ⑥: 두부 줄을 크게 */
export function TofuCard({ result, tap }: { result: Result; tap: boolean }) {
  return (
    <div className="flex flex-col gap-2 rounded-16 bg-background-gray-0 px-5 py-4 text-left shadow-level-4 select-none">
      <div className="flex items-center gap-3">
        <Image src="/ingredients/tofu.png" alt="" width={48} height={48} loading="eager" className="h-12 w-12 object-contain" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2 text-tutie-3 font-semibold text-font-gray-900">
            두부 <span className={badge}>냉장</span>
          </span>
          <ClearedBy result={result} />
        </span>
        <span className="self-start text-label-l font-semibold text-font-gray-900">D-2</span>
      </div>
      <div className="flex justify-end">
        <ClearButtons result={result} tap={tap} />
      </div>
    </div>
  );
}

/* ---------- 우리집 냉장고 (S2) ---------- */

const FRIDGE: { name: string; storage: Storage; days: number }[] = [
  { name: "우유", storage: "냉장", days: 4 },
  { name: "애호박", storage: "신선", days: 5 },
  { name: "대파", storage: "신선", days: 12 },
  { name: "계란", storage: "냉장", days: 14 },
  { name: "양파", storage: "신선", days: 20 },
  { name: "만두", storage: "냉동", days: 40 },
  { name: "김치", storage: "냉장", days: 60 },
];
const FILTERS = [
  ["전체", FRIDGE.length],
  ...(["냉장", "냉동", "신선", "소스"] as const).map((s) => [s, FRIDGE.filter((f) => f.storage === s).length] as const),
] as const;

export function FridgeScreen() {
  return (
    <>
      <Header title="우리집 냉장고" search />
      <div className="flex flex-col gap-6 px-4 pt-2">
        <div className="flex min-h-14 items-center gap-2 rounded-12 bg-background-gray-50 px-4 py-3">
          <Icon name="notifications" size={20} className="text-icon-gray-600" />
          <span className="flex flex-1 flex-col">
            <span className="text-label-l font-semibold text-font-gray-900">곧 기한이 끝나요 2개</span>
            <span className="text-body-2 text-font-gray-700">유통기한 7일 안 남았어요</span>
          </span>
          <Icon name="chevron_right" size={20} className="text-icon-gray-600" />
        </div>
        <div className="flex flex-col gap-3">
          <Title count={FRIDGE.length}>냉장고에 있어요</Title>
          <div className="-mr-4 flex gap-2 overflow-hidden">
            {FILTERS.map(([name, count], i) => (
              <span key={name} className={chipSingle(i === 0)}>
                {i === 0 && <Icon name="check" size={20} />}
                {name} {count}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FRIDGE.map((item) => {
              const src = itemIcon(item.name, item.storage).src;
              return (
                <span key={item.name} className={ingredientCard}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-12 bg-background-gray-50">
                    {src && <Image src={src} alt="" width={40} height={40} className="h-10 w-10 object-contain" />}
                  </span>
                  <span className="text-label-l font-semibold text-font-gray-900">{item.name}</span>
                  <span className="flex items-center gap-2">
                    <span className={badge}>{item.storage}</span>
                    <Days n={item.days} />
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- 영수증에서 찾은 재료 (S24-3) ---------- */

/** 영수증 그림과 휴대폰이 같이 쓰는 물건. 식품 5개 */
export const RECEIPT_FOODS: { text: string; name: string; storage: Storage }[] = [
  { text: "저지방 우유 900ml", name: "우유", storage: "냉장" },
  { text: "국산콩 두부 300g", name: "두부", storage: "냉장" },
  { text: "무항생제 대란 10구", name: "달걀", storage: "냉장" },
  { text: "흙대파 1단", name: "대파", storage: "신선" },
  { text: "고기 왕만두 1kg", name: "만두", storage: "냉동" },
];

function PickRow({
  on,
  thumb,
  name,
  meta,
  action,
}: {
  on: boolean;
  thumb: React.ReactNode;
  name: string;
  meta: string;
  action: string;
}) {
  return (
    <div className="flex min-h-16 items-center gap-2 px-3 py-2">
      <Check on={on} />
      {thumb}
      <span className="ml-1 flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body-1 font-semibold text-font-gray-900">{name}</span>
        <span className="truncate text-body-2 text-font-gray-700">{meta}</span>
      </span>
      <span className={button("secondary", "sm", "shrink-0")}>{action}</span>
    </div>
  );
}

const plainThumb = (icon: string) => (
  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-8 bg-background-gray-50 text-icon-gray-600">
    <Icon name={icon} />
  </span>
);
const listBox = `${card} divide-y divide-border-gray-100 overflow-hidden`;

/** read: 위에서부터 몇 줄을 읽었는지 (읽은 만큼 체크된다) */
export function ReceiptScreen({ read }: { read: number }) {
  return (
    <>
      <Header title="재료 6개를 찾았어요" back />
      <div className="flex flex-col gap-6 px-4 pt-2">
        <div className="flex flex-col gap-3">
          <div>
            <Title>이름을 확인해 주세요</Title>
            <p className="text-body-2 text-font-gray-700">영수증에 이름이 잘렸거나 흐려요</p>
          </div>
          <div className={listBox}>
            <PickRow
              on={false}
              thumb={plainThumb("receipt_long")}
              name="국산 옥수수로 만든"
              meta="이름을 적어야 남겨요"
              action="이름 적기"
            />
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div>
            <Title count={5}>냉장고에 남길 것</Title>
            <p className="text-body-2 text-font-gray-700">AI가 읽어서 틀릴 수 있어요. 이름을 확인해 주세요</p>
          </div>
          <div className={listBox}>
            {RECEIPT_FOODS.map((f, i) => (
              <PickRow
                key={f.name}
                on={i < read}
                thumb={<IngredientThumb name={f.name} storage={f.storage} />}
                name={f.name}
                meta={f.text}
                action="고치기"
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-12 bg-background-gray-50 p-4">
          <span className="flex flex-1 flex-col">
            <span className="text-body-1 font-semibold text-font-gray-900">빼 둔 것 4개</span>
            <span className="text-body-2 text-font-gray-700">과자·라면·술과 식품이 아닌 물건</span>
          </span>
          <Icon name="expand_more" />
        </div>
      </div>
    </>
  );
}

/* ---------- 알림 받기 (S10 켜짐) ---------- */

export function NotifyScreen({ arrived }: { arrived: boolean }) {
  return (
    <>
      <Header title="알림 받기" back />
      <div className="flex flex-col gap-8 px-4 pt-2">
        <div className="flex flex-col gap-2">
          <p className="text-heading-4 font-semibold text-font-gray-900">알림을 받고 있어요</p>
          <p className="text-body-1 text-font-gray-700">곧 기한이 끝나는 재료가 있을 때만 보내요.</p>
        </div>
        <div className="flex flex-col gap-2 rounded-12 bg-background-gray-50 p-4">
          <p className="text-label-s font-medium text-font-gray-700">금요일 밤 8시에 이렇게 와요</p>
          <div
            className={`flex items-center gap-3 rounded-8 bg-background-gray-0 p-3 transition-all duration-300 ease-out ${
              arrived ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"
            }`}
          >
            <Image src="/icon-192.png" alt="" width={40} height={40} unoptimized className="rounded-8" />
            <span className="flex min-w-0 flex-col">
              <span className="text-label-m font-semibold text-font-gray-900">프리지메이트</span>
              <span className="text-body-2 text-font-gray-900">곧 기한이 끝나는 재료가 3개 있어요</span>
            </span>
          </div>
        </div>
        <div className="flex min-h-[50px] items-center justify-between gap-3">
          <span className="text-body-1 text-font-gray-900">금요일 밤에 알려 주기</span>
          <span className="flex items-center gap-2 text-body-2 text-font-gray-700">
            켜짐
            <span className="relative h-7 w-12 rounded-20 bg-primary-800">
              <span className="absolute top-0.5 left-[22px] h-6 w-6 rounded-20 bg-background-gray-0 shadow" />
            </span>
          </span>
        </div>
      </div>
    </>
  );
}

/* ---------- 요리 › 만들 수 있어요 (S16) ---------- */

// 집에 돼지고기·김치·양파·대파·두부(D-2)가 있을 때 실제 규칙대로 뽑은 순서
const RECIPES: { name: string; have: number; total: number; soon?: boolean }[] = [
  { name: "김치찌개", have: 5, total: 5, soon: true },
  { name: "돼지고기 김치볶음", have: 4, total: 4 },
  { name: "부대찌개", have: 4, total: 5, soon: true },
  { name: "대패삼겹 간장덮밥", have: 3, total: 4 },
  { name: "김치볶음밥", have: 3, total: 4 },
  { name: "수육", have: 3, total: 4 },
];

export function CookScreen({ shown }: { shown: boolean }) {
  return (
    <>
      <Header title="요리" />
      <div className="flex flex-col gap-6 px-4 pt-2">
        <div className="flex text-center text-label-l font-semibold">
          <span className="flex h-10 flex-1 items-center justify-center border-b-2 border-primary-800 text-font-gray-900">만들 수 있어요</span>
          <span className="flex h-10 flex-1 items-center justify-center border-b-2 border-border-gray-200 text-font-gray-700">전체 레시피</span>
        </div>
        <div className="flex flex-col gap-2">
          <Title count={RECIPES.length}>만들 수 있어요</Title>
          {RECIPES.map((r, i) => (
            <div
              key={r.name}
              className={`flex min-h-14 items-center gap-3 py-3 ${shown ? "animate-rise" : "opacity-0"}`}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span className="flex flex-1 flex-col gap-1">
                <span className="text-label-l font-semibold text-font-gray-900">{r.name}</span>
                <span className="flex items-center gap-2 text-body-2 text-font-gray-700">
                  재료 {r.have}/{r.total}
                  {r.soon && (
                    <span className="rounded-4 bg-primary-50 px-[6px] py-[2px] text-caption-1 font-medium text-primary-800">곧 기한 재료</span>
                  )}
                </span>
              </span>
              <Icon name="chevron_right" size={20} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------- 살 것 (S19) ---------- */

const SHOPPING: { name: string; storage: Storage; meta: string }[] = [
  { name: "계란", storage: "냉장", meta: "냉장 · 다 썼어요 · 민수" },
  { name: "양배추", storage: "신선", meta: "신선 · 레시피 · 지은" },
  { name: "케첩", storage: "소스", meta: "소스 · 검색 · 지은" },
];

export function ShoppingScreen({ bought }: { bought: boolean }) {
  return (
    <>
      <Header title="살 것" search />
      <div className="flex flex-col gap-3 px-4">
        <div>
          <p className="text-tutie-2 font-semibold text-font-gray-900">{bought ? "3개 중 1개를 샀어요" : "살 것이 3개 있어요"}</p>
          <p className="mt-1 text-body-2 text-font-gray-700">
            {bought ? "유통기한은 다음 화면에서 정해요" : "산 재료를 눌러 골라 주세요"}
          </p>
        </div>
        <div className={listBox}>
          {SHOPPING.map((item, i) => (
            <PickRow
              key={item.name}
              on={i === 0 && bought}
              thumb={<IngredientThumb name={item.name} storage={item.storage} />}
              name={item.name}
              meta={item.meta}
              action="빼기"
            />
          ))}
        </div>
        <span
          className={`flex h-12 items-center justify-center rounded-8 text-label-l font-semibold transition-colors duration-200 ${
            bought ? "bg-primary-800 text-font-w-gray-0" : "bg-background-gray-100 text-font-gray-700"
          }`}
        >
          {bought ? "산 재료 1개 남기기" : "산 재료 남기기"}
        </span>
      </div>
    </>
  );
}

/* ---------- 검색 (S18) ---------- */

export function SearchScreen({ typed, found }: { typed: string; found: boolean }) {
  return (
    <>
      <Header title="검색" back />
      <div className="flex flex-col gap-6 px-4 pt-2">
        <div className="flex h-12 items-center gap-2 rounded-8 bg-background-gray-50 px-3 text-body-1 text-font-gray-900">
          <Icon name="search" size={20} className="text-icon-gray-600" />
          <span className="flex flex-1 items-center">
            {typed || <span className="text-font-gray-700">재료나 요리 이름으로 찾기</span>}
            {typed && !found && <span className="ml-0.5 h-5 w-0.5 bg-primary-800" />}
          </span>
          {typed && <Icon name="cancel" />}
        </div>
        <div className={`flex flex-col gap-2 transition-opacity duration-300 ${found ? "opacity-100" : "opacity-0"}`}>
          <Title count={1}>집에 있어요</Title>
          <div className="flex min-h-14 items-center gap-2 py-3">
            <span className="text-body-1 font-medium text-font-gray-900">굴소스</span>
            <span className={badge}>소스</span>
            <span className="ml-auto">
              <Days n={40} />
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
