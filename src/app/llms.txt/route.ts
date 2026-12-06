import { getPublicAnnouncementList } from "@/lib/data/public-announcements";
import { INCOME_100_BY_HOUSEHOLD, INCOME_TABLE_YEAR } from "@/lib/income";
import { HOUSING_TYPE_HINT } from "@/lib/regions";
import { SITE_DESCRIPTION, SITE_NAME, abs } from "@/lib/seo";
import { AGENCY_PAGES, REGION_FULL, TYPE_GUIDES, regionHref, typeHref } from "@/lib/landing";
import { REGIONS } from "@/lib/regions";

/**
 * /llms.txt: ChatGPT·Claude·Perplexity 같은 AI 검색이 사이트를 빠르게 이해하도록 쓴 요약(llmstxt.org 형식).
 * 화면에 있는 사실(무료·판정 방식·데이터 출처)과 지금 접수 중인 공고 목록으로 만든다.
 */
export const revalidate = 3600;

const NL = String.fromCharCode(10);
const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;

export async function GET() {
  let list: Awaited<ReturnType<typeof getPublicAnnouncementList>> = [];
  try {
    list = await getPublicAnnouncementList();
  } catch {
    // 공고 목록 없이도 사이트 설명은 낸다
  }
  const types = Object.entries(HOUSING_TYPE_HINT)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join(NL);
  const income = Object.entries(INCOME_100_BY_HOUSEHOLD)
    .slice(0, 6)
    .map(([n, v]) => `- ${n}인 가구: 100% ${won(v)} / 70% ${won(v * 0.7)} / 50% ${won(v * 0.5)}`)
    .join(NL);
  const anns = list
    .slice(0, 300)
    .map((a) => `- [${a.title}](${abs(`/announcements/${encodeURIComponent(a.id)}`)}): ${a.housing_type} · ${a.district} · 접수 ${a.apply_start} ~ ${a.apply_end}`)
    .join(NL);

  const body = `# ${SITE_NAME}

> ${SITE_DESCRIPTION}

${SITE_NAME}은 한국의 무료 공공주택 공고 모음·자격 판정 서비스입니다. 마이홈포털(LH·지방 도시공사 임대), 청약홈(아파트 분양), 서울시 청년안심주택 누리집, SH 인터넷청약, GH 주택 청약·임대센터의 공고를 하루 두 번 가져옵니다.
사는 곳·나이·소득 구간·결혼·집 유무를 고르면 공고마다 신청 가능 여부와 예상 순위를 공고문의 자격 요건으로 계산합니다. 결과는 참고용이며 최종 자격은 공급기관 심사로 정해집니다. 가입 없이 쓸 수 있고, 가입해도 소득은 금액이 아니라 구간만 저장합니다.

## 주요 화면

- [공고 찾기](${abs("/announcements")}): 지금 접수 중인 LH 임대주택·행복주택·국민임대·청년안심주택·매입임대·전세임대·장기전세·공공분양·민영분양 공고, 지역·유형 필터
- [청약 가점 계산기](${abs("/tools/gajeom")}): 무주택 기간(최대 32점)·부양가족(35점)·청약통장 가입 기간(17점)으로 민영 아파트 청약 가점 84점 만점 계산, 1순위 예치금 표
- [소득 구간 계산기](${abs("/tools/income")}): 월 건강보험료로 도시근로자 월평균소득 대비 내 소득 구간(50·70·100·120·150%) 계산

## 주택 유형 (유형별 안내와 접수 중 공고)

${TYPE_GUIDES.map((g) => `- [${g.headline}](${abs(typeHref(g))}): ${g.intro} ${g.who}`).join(NL)}

## 지역별 공고

${REGIONS.map((r) => `- [${REGION_FULL[r]} 임대주택·청약 공고](${abs(regionHref(r))})`).join(NL)}

## 기관별 공고

${AGENCY_PAGES.map((a) => `- [${a.headline}](${abs(`/agency/${a.slug}`)}): ${a.intro}`).join(NL)}

## 주택 유형 한 줄 요약

${types}

## ${INCOME_TABLE_YEAR}년 도시근로자 가구원수별 월평균소득 (공공임대 소득 기준)

${income}

공고마다 적용 비율(예: 70% 이하, 100% 이하)과 적용 연도가 다르니 공고문을 확인해야 합니다.

## 지금 접수 중인 공고 (${list.length}건)

${anns || "- (지금은 목록을 가져오지 못했습니다)"}
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
