/** 구조화 데이터(JSON-LD) 한 덩어리. `<`를 이스케이프해 문자열 속 태그가 스크립트를 닫지 못하게 한다 */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
