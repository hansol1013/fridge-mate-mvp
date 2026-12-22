import type { Metadata } from "next";
import { InfoBox, PageBody } from "@/app/components";
import { pageMain, textLink } from "@/app/ui";
import { CONTACT_EMAIL, EFFECTIVE_DATE, OPERATOR, SECTIONS, SUMMARY } from "./content";
import { PolicyHeader } from "./policy-header";

export const metadata: Metadata = {
  title: "개인정보 처리방침 | 냉장고 메이트",
  description: "냉장고 메이트가 어떤 개인정보를 왜 쓰고, 언제 지우는지 알려 드려요.",
};

// 개인정보 처리방침 (S21-3, 2026-12-22 사용자). 로그인하지 않아도 볼 수 있다. 글은 content.ts
export default function PrivacyPage() {
  return (
    <main className={pageMain}>
      <PolicyHeader />
      <PageBody className="break-keep">
        <div className="flex flex-col gap-4">
          <p className="text-body-1 text-font-gray-700">
            냉장고 메이트(운영자 {OPERATOR})는 개인정보 보호법을 지키며, 어떤 정보를 어떻게 쓰는지 아래처럼 알려 드려요.
          </p>
          <InfoBox testId="privacy-summary">
            <h2 className="text-body-1 font-semibold text-font-gray-900">한눈에 보기</h2>
            <Points points={SUMMARY} />
          </InfoBox>
        </div>

        {SECTIONS.map(({ title, intro, groups, points }) => (
          <section key={title} className="flex flex-col gap-3">
            <h2 className="text-tutie-3 font-semibold text-font-gray-900">{title}</h2>
            {intro && <p className="text-body-2 text-font-gray-700">{intro}</p>}
            {groups?.map((group) => (
              <InfoBox key={group.name}>
                <h3 className="text-body-2 font-semibold text-font-gray-900">{group.name}</h3>
                <ul className="flex flex-col gap-1 text-body-2 text-font-gray-700">
                  {group.lines.map((line) => (
                    <li key={line} className="[overflow-wrap:anywhere]">
                      {line}
                    </li>
                  ))}
                </ul>
              </InfoBox>
            ))}
            {points && <Points points={points} />}
          </section>
        ))}

        <p className="text-body-2 text-font-gray-700">
          궁금한 점은{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className={textLink}>
            {CONTACT_EMAIL}
          </a>
          으로 보내 주세요. 이 방침은 {EFFECTIVE_DATE}부터 적용돼요.
        </p>
      </PageBody>
    </main>
  );
}

function Points({ points }: { points: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 text-body-2 text-font-gray-700">
      {points.map((point) => (
        <li key={point} className="[overflow-wrap:anywhere]">
          {point}
        </li>
      ))}
    </ul>
  );
}
