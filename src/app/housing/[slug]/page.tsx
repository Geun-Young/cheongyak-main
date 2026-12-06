import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { Chips, FaqList, Listing, Section } from "@/components/LandingParts";
import { ButtonLink, Card, Container, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/announcements";
import { REGION_FULL, TYPE_GUIDES, inRegion, ofType, regionTypeHref, typeGuideBySlug, typeHref } from "@/lib/landing";
import { REGIONS } from "@/lib/regions";
import { breadcrumbLd, faqLd } from "@/lib/seo";

export async function generateMetadata(props: PageProps<"/housing/[slug]">): Promise<Metadata> {
  const g = typeGuideBySlug((await props.params).slug);
  if (!g) return {};
  const title = `${g.headline} · 지금 접수 중`;
  const description = `${g.intro} 지금 접수 중인 ${g.type} 공고를 매일 모으고, 내 조건으로 신청 자격과 순위를 무료로 계산해 드려요.`;
  return { title, description, keywords: g.keywords, alternates: { canonical: typeHref(g) }, openGraph: { title, description, url: typeHref(g) } };
}

export default async function HousingTypePage(props: PageProps<"/housing/[slug]">) {
  const g = typeGuideBySlug((await props.params).slug);
  if (!g) notFound();
  const all = await getAnnouncements();
  const items = all.filter((a) => ofType(a, g.type));
  const byRegion = REGIONS.map((r) => ({ r, n: items.filter((a) => inRegion(a, r)).length })).filter((x) => x.n > 0);

  return (
    <Container className="py-6 md:py-10">
      <JsonLd data={breadcrumbLd([{ name: "홈", path: "/" }, { name: "주택 유형", path: "/housing" }, { name: g.type, path: typeHref(g) }])} />
      <JsonLd data={faqLd(g.faq)} />
      <PageTitle title={g.headline} lead={g.intro} />

      <Section title={`지금 접수 중인 ${g.type} 공고 ${items.length}건`}>
        {byRegion.length > 0 && <Chips links={byRegion.map(({ r, n }) => ({ href: regionTypeHref(r, g), label: `${REGION_FULL[r]} ${g.type}`, count: n }))} />}
        <Listing items={items} empty={`지금 접수 중인 ${g.type} 공고가 없어요. 공고는 하루 두 번 새로 모아요.`} />
      </Section>

      <Section title={`${g.type}, 누가 신청할 수 있나요`}>
        <p>{g.who}</p>
        <p>{g.cost}</p>
        <p>
          <strong className="text-ink">신청하는 곳.</strong> {g.apply}
        </p>
        <Card className="border-brand/30 bg-brand-tint">
          <p className="text-[16px] font-bold text-ink">내 조건으로 바로 판정</p>
          <p className="mt-1 text-[15px]">사는 곳·나이·소득·결혼·집 유무 다섯 가지만 고르면 공고마다 신청 가능 여부와 순위를 계산해 드려요.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <ButtonLink href="/#quick">조건 고르기</ButtonLink>
            <ButtonLink href="/tools/income" variant="secondary">
              소득 구간 계산기
            </ButtonLink>
          </div>
        </Card>
      </Section>

      <Section title="자주 묻는 질문">
        <FaqList faq={g.faq} />
      </Section>

      <Section title="다른 주택 유형">
        <Chips links={TYPE_GUIDES.filter((o) => o.slug !== g.slug).map((o) => ({ href: typeHref(o), label: o.type }))} />
      </Section>
    </Container>
  );
}
