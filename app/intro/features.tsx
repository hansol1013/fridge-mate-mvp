import Image from "next/image";
import { CookMock, NotifyMock, PickDemo, ReceiptMock, SearchMock, ShoppingMock, SoonMock } from "./feature-mocks";
import { SectionHead, container } from "./section-head";

// L-3 재료 챙기기 (밝음) · L-4 요리와 장보기 (어두움)

type CardText = { label: string; title: React.ReactNode; body: React.ReactNode; dark?: boolean };

function Text({ label, title, body, dark = false, big = false }: CardText & { big?: boolean }) {
  return (
    <div data-reveal="up" className="flex flex-col gap-2">
      <p className={`text-label-l font-semibold ${dark ? "text-primary-200" : "text-primary-800"}`}>{label}</p>
      <h3
        className={`text-tutie-1 font-semibold ${big ? "lg:text-heading-3" : "lg:text-heading-4"} ${
          dark ? "text-font-w-gray-0" : "text-font-gray-900"
        }`}
      >
        {title}
      </h3>
      <p className={`text-body-1 lg:mt-1 ${dark ? "text-font-w-gray-300" : "text-font-gray-700"}`}>{body}</p>
    </div>
  );
}

const cardBase = "relative flex flex-col overflow-hidden rounded-24 px-6 pt-7 lg:h-[600px]";
/** 반쪽 카드: 글 → 아래가 잘린 휴대폰 */
function HalfCard({ children, face, ...text }: CardText & { children: React.ReactNode; face?: string }) {
  return (
    <article className={`${cardBase} h-[520px] lg:px-12 lg:pt-12 ${text.dark ? "bg-gray-800" : "bg-background-gray-50"}`}>
      <Text {...text} />
      {face && (
        <Image src={face} alt="" width={56} height={56} unoptimized className="absolute top-6 right-5 size-14 lg:hidden" />
      )}
      {children}
    </article>
  );
}

export function CareFeatures() {
  return (
    <section id="care" aria-labelledby="care-title" className="scroll-mt-16 py-16 lg:scroll-mt-20 lg:py-30">
      <div className={`${container} flex flex-col gap-8 lg:gap-12`}>
        <SectionHead id="care-title" icon="kitchen" label="재료 챙기기" title="넣어 둔 재료를" accent="잊기 전에 챙겨요" />
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[repeat(6,1fr)]">
          <article className={`${cardBase} h-[680px] bg-background-gray-50 lg:col-span-2 lg:px-14 lg:pt-16 xl:col-span-4`}>
            <Text
              big
              label="영수증으로 남기기"
              title={
                <>
                  영수증을 찍으면
                  <br />
                  재료를 찾아 줘요
                </>
              }
              body={
                <>
                  산 재료 이름을 AI가 골라 줘요.
                  <br />
                  확인하고 구분과 유통기한만 정하면 돼요.
                </>
              }
            />
            <p className="mt-2 text-body-2 text-font-gray-700">
              로그인한 뒤 냉장고 화면의 [+]에서 써요
              <br />
              한 집에 하루 5장 · AI가 읽어서 틀릴 수 있어요
            </p>
            <ReceiptMock />
          </article>

          <article
            className={`${cardBase} bg-background-gray-50 pb-7 lg:col-span-2 lg:h-auto lg:px-12 lg:pt-12 lg:pb-12 xl:h-[600px]`}
          >
            <Text
              label="직접 고르기"
              title={
                <>
                  영수증이 없어도 <br className="hidden lg:block" />
                  골라서 남겨요
                </>
              }
              body={
                <>
                  여러 개를 고르고 한 번에 정해요.
                  <br />
                  로그인 없이도 쓸 수 있어요.
                </>
              }
            />
            <PickDemo />
          </article>

          <div className="contents xl:col-span-6 xl:grid xl:grid-cols-2 xl:gap-4">
            <HalfCard
              face="/may/soon.webp"
              label="곧 기한이 끝나요"
              title={
                <>
                  기한이 다가온 재료를
                  <br />
                  먼저 보여 줘요
                </>
              }
              body={
                <>
                  유통기한이 7일 안 남으면 맨 위에 모아요. <br className="hidden lg:block" />다 썼거나 버렸으면 한 번만 누르면 돼요.
                </>
              }
            >
              <SoonMock />
            </HalfCard>
            <HalfCard
              label="금요일 밤 알림"
              title={
                <>
                  주말 메뉴를 정할 때
                  <br />한 번 알려드려요
                </>
              }
              body={
                <>
                  곧 기한이 끝나는 재료가 있으면 금요일 밤 8시에 보내요. <br className="hidden lg:block" />
                  로그인하고 알림을 켜면 받을 수 있어요.
                </>
              }
            >
              <NotifyMock />
            </HalfCard>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CookFeatures() {
  return (
    <section id="cook" aria-labelledby="cook-title" className="relative scroll-mt-16 py-16 lg:scroll-mt-20 lg:py-30">
      {/* 어두운 바탕: 스크롤하면 둥근 판이 화면 폭까지 넓어진다 */}
      <div
        aria-hidden="true"
        data-scrub="grow"
        className="absolute inset-0 bg-gray-900 [clip-path:inset(0_calc((1-var(--p,1))*8%)_0_calc((1-var(--p,1))*8%)_round_calc((1-var(--p,1))*64px)_calc((1-var(--p,1))*64px)_0_0)]"
      />
      <div className={`${container} relative flex flex-col gap-8 lg:gap-12`}>
        <SectionHead
          id="cook-title"
          dark
          icon="restaurant_menu"
          label="요리와 장보기"
          title="있는 재료로 요리하고"
          accent="필요한 것만 사요"
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <article className={`${cardBase} h-[680px] bg-gray-800 lg:col-span-2 lg:flex-row lg:justify-between lg:pt-0 lg:pr-20 lg:pl-16 xl:pr-30`}>
            <div className="lg:pt-18">
              <Text
                big
                dark
                label="만들 수 있어요"
                title={
                  <>
                    지금 재료로
                    <br />
                    만들 수 있는 요리를 찾아요
                  </>
                }
                body={
                  <>
                    재료를 많이 갖춘 요리부터 보여 줘요. <br className="hidden lg:block" />곧 기한인 재료를 쓰는 요리에는 표시가 붙어요.
                  </>
                }
              />
            </div>
            <CookMock />
          </article>
          <HalfCard
            dark
            label="살 것"
            title={
              <>
                다 쓴 재료는
                <br />살 것에 담겨요
              </>
            }
            body={
              <>
                누가 다 썼는지 함께 보여요. <br className="hidden lg:block" />
                산 재료는 골라서 다시 냉장고에 남겨요.
              </>
            }
          >
            <ShoppingMock />
          </HalfCard>
          <HalfCard
            dark
            label="검색"
            title={
              <>
                마트에서도
                <br />
                집에 있는지 바로 찾아요
              </>
            }
            body={
              <>
                재료 이름을 넣으면 남은 날까지 보여요. <br className="hidden lg:block" />
                집에 없으면 살 것에 담아 둬요.
              </>
            }
          >
            <SearchMock />
          </HalfCard>
        </div>
        <p className="text-center text-body-2 text-font-w-gray-300">요리·살 것·검색은 로그인하면 쓸 수 있어요</p>
      </div>
    </section>
  );
}
