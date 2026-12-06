import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Chips } from "@/components/LandingParts";
import { Container, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/announcements";
import { REGION_FULL, inRegion, regionHref } from "@/lib/landing";
import { REGIONS } from "@/lib/regions";
import { breadcrumbLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "지역별 임대주택·청약 공고 (서울·경기·인천·부산·대구 등 17개 시도)",
  description: "서울, 경기도, 인천, 부산, 대구 등 17개 시도별로 지금 접수 중인 행복주택·국민임대·매입임대·청년안심주택·아파트 청약 공고를 모아 봐요.",
  alternates: { canonical: "/region" },
};

export default async function RegionHub() {
  const all = await getAnnouncements();
  return (
    <Container className="py-6 md:py-10">
      <JsonLd data={breadcrumbLd([{ name: "홈", path: "/" }, { name: "지역별 공고", path: "/region" }])} />
      <PageTitle title="지역별 공고" lead="사는 곳이나 이사 갈 곳을 골라 보세요. 지금 접수 중인 공고 수예요." />
      <div className="mt-6">
        <Chips links={REGIONS.map((r) => ({ href: regionHref(r), label: REGION_FULL[r], count: all.filter((a) => inRegion(a, r)).length }))} />
      </div>
    </Container>
  );
}
