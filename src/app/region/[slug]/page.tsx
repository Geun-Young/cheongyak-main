import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { Chips, Listing, Section } from "@/components/LandingParts";
import { ButtonLink, Card, Container, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/announcements";
import { REGION_FULL, TYPE_GUIDES, inRegion, ofType, regionBySlug, regionHref, regionTypeHref } from "@/lib/landing";
import { REGIONS } from "@/lib/regions";
import { breadcrumbLd } from "@/lib/seo";

export async function generateMetadata(props: PageProps<"/region/[slug]">): Promise<Metadata> {
  const r = regionBySlug((await props.params).slug);
  if (!r) return {};
  const n = REGION_FULL[r];
  const title = `${n} 임대주택·행복주택·청약 공고 (오늘 접수 중)`;
  const description = `${n} 지역에 지금 접수 중인 LH·도시공사 임대주택(행복주택·국민임대·매입임대·영구임대)과 아파트 청약 공고를 매일 모아요. 내 조건으로 신청 자격과 순위를 무료로 계산하세요.`;
  return {
    title,
    description,
    keywords: [`${n} 임대주택`, `${n} 행복주택`, `${n} 국민임대`, `${n} 청약`, `${n} 공공임대`, `${n} 임대아파트`, `${n} 매입임대`],
    alternates: { canonical: regionHref(r) },
    openGraph: { title, description, url: regionHref(r) },
  };
}

export default async function RegionPage(props: PageProps<"/region/[slug]">) {
  const r = regionBySlug((await props.params).slug);
  if (!r) notFound();
  const n = REGION_FULL[r];
  const items = (await getAnnouncements()).filter((a) => inRegion(a, r));
  const types = TYPE_GUIDES.map((g) => ({ g, c: items.filter((a) => ofType(a, g.type)).length })).filter((x) => x.c > 0);
  return (
    <Container className="py-6 md:py-10">
      <JsonLd data={breadcrumbLd([{ name: "홈", path: "/" }, { name: "지역별 공고", path: "/region" }, { name: n, path: regionHref(r) }])} />
      <PageTitle title={`${n} 임대주택·청약 공고`} lead={`${n}에서 지금 접수 중인 공공임대·분양 공고 ${items.length}건을 모았어요. 하루 두 번 새로 가져와요.`} />

      <Section title="유형별로 보기">
        {types.length ? <Chips links={types.map(({ g, c }) => ({ href: regionTypeHref(r, g), label: `${n} ${g.type}`, count: c }))} /> : <p>지금 접수 중인 공고가 없어요.</p>}
      </Section>

      <Section title={`지금 접수 중 ${items.length}건`}>
        <Listing items={items} empty={`지금 ${n}에 접수 중인 공고가 없어요. 공고는 하루 두 번 새로 모아요.`} />
      </Section>

      <Section title="내 조건으로 판정하기">
        <Card className="border-brand/30 bg-brand-tint">
          <p className="text-[15px]">사는 곳·나이·소득·결혼·집 유무만 고르면 {n} 공고마다 신청 가능 여부와 순위를 계산해 드려요. 해당 지역 거주 요건도 함께 봐요.</p>
          <ButtonLink href="/#quick" className="mt-3">
            조건 고르기
          </ButtonLink>
        </Card>
      </Section>

      <Section title="다른 지역">
        <Chips links={REGIONS.filter((o) => o !== r).map((o) => ({ href: regionHref(o), label: REGION_FULL[o] }))} />
      </Section>
    </Container>
  );
}
