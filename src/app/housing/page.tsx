import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Card, Container, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/announcements";
import { TYPE_GUIDES, ofType, typeHref, typeHint } from "@/lib/landing";
import { breadcrumbLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "공공임대·분양 주택 유형 총정리 (행복주택·국민임대·청년안심주택·매입임대)",
  description: "행복주택, 국민임대, 영구임대, 매입임대, 전세임대, 장기전세, 청년안심주택, 신혼희망타운, 공공분양, 민영분양까지 주택 유형별 대상과 신청 방법, 지금 접수 중인 공고를 한곳에.",
  alternates: { canonical: "/housing" },
};

export default async function HousingHub() {
  const all = await getAnnouncements();
  return (
    <Container className="py-6 md:py-10">
      <JsonLd data={breadcrumbLd([{ name: "홈", path: "/" }, { name: "주택 유형", path: "/housing" }])} />
      <PageTitle title="주택 유형 총정리" lead="이름이 비슷해 헷갈리는 공공주택, 유형마다 누가 신청할 수 있는지와 지금 접수 중인 공고를 모았어요." />
      <ul className="mt-6 grid gap-3 md:grid-cols-2">
        {TYPE_GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={typeHref(g)} className="block h-full">
              <Card className="h-full hover:border-brand">
                <p className="flex items-center justify-between text-[17px] font-bold text-ink">
                  {g.type}
                  <span className="text-[13px] font-semibold text-brand tnum">접수 중 {all.filter((a) => ofType(a, g.type)).length}건</span>
                </p>
                <p className="mt-1 text-[14px] text-ink-2">{typeHint(g.type)}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
