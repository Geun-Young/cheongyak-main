/**
 * 검색엔진·AI 검색(GEO)용 공통 값과 구조화 데이터(JSON-LD).
 * 구조화 데이터는 화면에 보이는 내용과 같아야 한다. 없는 별점·후기·가격을 넣지 않는다.
 */
export const SITE_URL = "https://cheongyak.omaru.kr";
export const SITE_NAME = "청약순위계산기";
/** IndexNow 키. 같은 값의 파일이 public/<키>.txt 에 있다 */
export const INDEXNOW_KEY = "352407cc0bde5b384f84dadb3e9e4195";

export const SITE_DESCRIPTION =
  "LH 임대주택·행복주택·청년안심주택·국민임대·SH 청약·청약홈 분양 공고를 매일 한곳에 모으고, 내 조건(지역·나이·소득·결혼·집 유무)으로 신청 자격과 예상 순위를 무료로 계산합니다. 청약 가점 계산기, 소득 구간 계산기 포함.";

export const KEYWORDS = [
  "청약순위계산기",
  "LH 임대주택",
  "행복주택",
  "청년안심주택",
  "LH 행복주택",
  "국민임대",
  "공공임대주택",
  "청년주택",
  "SH 청약",
  "LH 청약",
  "청약 일정",
  "청약 가점 계산기",
  "청약 1순위 조건",
  "국민임대 소득기준",
  "도시근로자 월평균소득",
];

export const abs = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

export const ORG_ID = `${SITE_URL}/#organization`;

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

/** 무료 웹 도구 하나 */
export function webAppLd(name: string, path: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    url: abs(path),
    description,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    inLanguage: "ko-KR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" },
    publisher: { "@id": ORG_ID },
  };
}
