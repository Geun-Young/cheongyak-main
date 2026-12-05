import type { Metadata } from "next";
import { IncomeCalculator } from "@/components/IncomeCalculator";
import { Card, Container, PageTitle } from "@/components/ui";
import { JsonLd } from "@/components/JsonLd";
import { INCOME_100_BY_HOUSEHOLD, INCOME_TABLE_YEAR } from "@/lib/income";
import { breadcrumbLd, webAppLd } from "@/lib/seo";

const PCTS = [50, 70, 100, 120, 150];
const HOUSEHOLDS = [1, 2, 3, 4, 5, 6];
const won = (n: number) => Math.round(n).toLocaleString("ko-KR");

export const metadata: Metadata = {
  title: `소득 구간 계산기 · ${INCOME_TABLE_YEAR}년 도시근로자 월평균소득 기준표 (공공임대 소득기준)`,
  description:
    "월 건강보험료만 넣으면 도시근로자 월평균소득 대비 내 소득 구간(50·70·100·120·150%)을 계산해요. 국민임대·행복주택·청년안심주택 공고의 소득 기준을 가구원수별 금액표로 바로 확인하세요.",
  keywords: ["도시근로자 월평균소득", "2026 도시근로자 월평균소득", "국민임대 소득기준", "행복주택 소득기준", "공공임대 소득기준", "소득 구간 계산기", "건강보험료 소득 계산"],
  alternates: { canonical: "/tools/income" },
};

export default function IncomeToolPage() {
  return (
    <Container className="py-6 md:py-10">
      <JsonLd data={webAppLd("소득 구간 계산기", "/tools/income", "월 건강보험료로 도시근로자 월평균소득 대비 소득 구간을 계산하는 무료 도구")} />
      <JsonLd data={breadcrumbLd([{ name: "홈", path: "/" }, { name: "소득 구간 계산기", path: "/tools/income" }])} />
      <PageTitle
        title="소득 구간 계산기"
        lead="공고에 적힌 「도시근로자 월평균소득의 100% 이하」가 나한테 해당되는지, 월 건강보험료 하나로 계산해요. 금액은 어디에도 저장하지 않아요."
      />
      <Card className="mt-6">
        <IncomeCalculator />
      </Card>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          {
            level: "지금",
            title: "건강보험료로 역산",
            body: "직장가입자는 보험료가 보수월액에 비례해서 오차가 1% 안쪽이에요. 지역가입자는 재산이 섞여 있어 추정치예요.",
          },
          {
            level: "다음",
            title: "납부확인서 사진으로 자동 입력",
            body: "The건강보험 앱이나 정부24에서 받은 납부확인서를 올리면 보험료를 읽어 자동으로 채워요. 원본은 바로 지워요.",
          },
          {
            level: "이후",
            title: "공공 마이데이터로 직접 확인",
            body: "동의만 하면 건강보험료 납부확인서·소득금액증명을 행정안전부 API로 받아와요. 기관 심사 자료와 같은 값이에요.",
          },
        ].map((s) => (
          <Card key={s.title}>
            <p className="text-[12px] font-bold text-brand">{s.level}</p>
            <p className="mt-1 text-[16px] font-bold text-ink">{s.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{s.body}</p>
          </Card>
        ))}
      </div>
      <section className="mt-10">
        <h2 className="text-xl font-extrabold text-ink">{INCOME_TABLE_YEAR}년 도시근로자 가구원수별 월평균소득</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-2">
          공고에 적힌 「월평균소득 ○○% 이하」의 실제 금액이에요(세전, 원). 공고마다 적용 비율과 적용 연도가 다르니 공고문을 꼭 함께 보세요.
        </p>
        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full whitespace-nowrap text-right text-[14px] tnum">
            <thead className="bg-ground text-[13px] text-ink-3">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold">가구원수</th>
                {PCTS.map((p) => (
                  <th key={p} className="px-4 py-2.5 font-semibold">
                    {p}%
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {HOUSEHOLDS.map((n) => (
                <tr key={n} className="border-t border-line">
                  <th className="px-4 py-2.5 text-left font-semibold text-ink">{n}인</th>
                  {PCTS.map((p) => (
                    <td key={p} className={p === 100 ? "px-4 py-2.5 font-bold text-ink" : "px-4 py-2.5 text-ink-2"}>
                      {won((INCOME_100_BY_HOUSEHOLD[n] * p) / 100)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Container>
  );
}
