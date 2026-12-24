import { Icon } from "../components";
import { focusRing } from "../ui";
import { SectionHead, container } from "./section-head";

// L-6 자주 묻는 질문. <details> 라 키보드·찾기(Ctrl+F)가 그대로 되고, 여러 개를 함께 열 수 있다.
// 펼치는 움직임(200ms)을 모르는 브라우저에서는 바로 열린다

const QUESTIONS: { q: string; a: string[] }[] = [
  {
    q: "로그인하지 않아도 쓸 수 있나요?",
    a: [
      "네. 재료를 남기고, 목록을 보고, 다 썼어요·버렸어요로 치우는 것까지 돼요.",
      "이때 재료는 지금 쓰는 브라우저에만 저장돼요. 브라우저 기록을 지우면 재료도 사라질 수 있어요.",
      "가족과 함께 보기, 영수증으로 남기기, 요리, 살 것, 검색, 알림은 로그인하면 쓸 수 있어요. 같은 브라우저에서 로그인하면 적어 둔 재료가 옮겨져요.",
    ],
  },
  {
    q: "가족과는 어떻게 같이 써요?",
    a: [
      "로그인한 뒤 '우리 집'에서 초대 링크를 만들어 보내 주세요. 링크는 7일 동안 쓸 수 있어요.",
      "받은 가족도 로그인하고 들어오면 같은 냉장고 목록을 봐요.",
    ],
  },
  {
    q: "아이폰에서도 알림이 오나요?",
    a: [
      "네. 다만 아이폰은 로그인하고, 프리지메이트를 홈 화면에 추가한 다음 거기서 알림을 켜야 해요. iOS 16.4 이상이어야 해요.",
      "알림은 곧 기한이 끝나는 재료가 있을 때만 금요일 밤에 한 번 보내요. 재료마다 따로 보내지는 않아요.",
    ],
  },
  {
    q: "앱을 설치해야 하나요?",
    a: [
      "아니요. 인터넷 브라우저에서 바로 써요. 앱스토어에는 아직 없어요.",
      "자주 쓴다면 로그인한 뒤 홈 화면에 추가해 두세요. 앱처럼 바로 열려요.",
    ],
  },
  {
    q: "유통기한을 모르는 재료는 어떻게 해요?",
    a: [
      "'기한 없음'으로 남길 수 있어요. 냉장고 목록에는 똑같이 보여요.",
      "대신 '곧 기한이 끝나요'와 금요일 밤 알림에는 나오지 않아요. 나중에 날짜를 고치려면 로그인이 필요해요.",
    ],
  },
  {
    q: "영수증 사진은 어디로 가나요?",
    a: [
      "동의한 사람의 사진만 미국 회사 Anthropic으로 보내 AI가 재료 이름을 읽어요. 그 회사는 보통 30일 안에 지우고, 우리는 사진을 저장하지 않아요.",
      "한 집에서 하루 5장까지 읽을 수 있어요. 동의하지 않아도 재료를 직접 골라 남길 수 있어요.",
    ],
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${container} scroll-mt-16 pt-4 pb-16 lg:scroll-mt-20 lg:pt-8 lg:pb-30`}>
      <SectionHead id="faq-title" align="left" icon="help" label="도움말" title="자주 묻는 질문">
        시작하기 전에 궁금한 점을 모았어요.
      </SectionHead>
      <div className="mt-6 lg:mt-12">
        {QUESTIONS.map(({ q, a }) => (
          <details
            key={q}
            data-reveal="up"
            className="group border-b border-border-gray-200 [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-clip motion-safe:details-content:transition-all motion-safe:details-content:transition-discrete motion-safe:details-content:duration-200 open:details-content:h-auto"
          >
            <summary
              className={`flex min-h-20 cursor-pointer list-none items-center justify-between gap-4 rounded-8 py-4 text-label-l font-semibold text-font-gray-900 lg:min-h-27 lg:text-tutie-2 [&::-webkit-details-marker]:hidden ${focusRing}`}
            >
              {q}
              <Icon name="expand_more" className="shrink-0 transition-transform duration-200 group-open:rotate-180 lg:mr-4" />
            </summary>
            <div className="flex max-w-[880px] flex-col gap-1 pb-6 text-body-1 text-font-gray-700 lg:pb-9">
              {a.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
