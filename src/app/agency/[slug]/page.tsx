import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { Chips, FaqList, Listing, Section } from "@/components/LandingParts";
import { ButtonLink, Card, Container, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/announcements";
import { AGENCY_PAGES, TYPE_GUIDES, agencyBySlug, ofType, typeHref } from "@/lib/landing";
import { breadcrumbLd, faqLd } from "@/lib/seo";

export async function generateMetadata(props: PageProps<"/agency/[slug]">): Promise<Metadata> {
  const ag = agencyBySlug((await props.params).slug);
  if (!ag) return {};
  const title = `${ag.headline} (오늘 접수 중)`;
  return { title, description: ag.intro, keywords: ag.keywords, alternates: { canonical: `/agency/${ag.slug}` }, openGraph: { title, description: ag.intro, url: `/agency/${ag.slug}` } };
}

export default async function AgencyPage(props: PageProps<"/agency/[slug]">) {
  const ag = agencyBySlug((await props.params).slug);
  if (!ag) notFound();
  const items = (await getAnnouncements()).filter((a) => a.agency.code === ag.code);
  const types = TYPE_GUIDES.map((g) => ({ g, c: items.filter((a) => ofType(a, g.type)).length })).filter((x) => x.c > 0);
  return (
    <Container className="py-6 md:py-10">
      <JsonLd data={breadcrumbLd([{ name: "홈", path: "/" }, { name: ag.name, path: `/agency/${ag.slug}` }])} />
      {ag.faq && <JsonLd data={faqLd(ag.faq)} />}
      <PageTitle title={ag.headline} lead={ag.intro} />
      {types.length > 0 && (
        <Section title="유형별">
          <Chips links={types.map(({ g, c }) => ({ href: typeHref(g), label: g.type, count: c }))} />
        </Section>
      )}
      <Section title={`지금 접수 중 ${items.length}건`}>
        <Listing items={items} empty={`지금 접수 중인 ${ag.name} 공고가 없어요. 공고는 하루 두 번 새로 모아요.`} />
      </Section>
      <Section title="내 조건으로 판정하기">
        <Card className="border-brand/30 bg-brand-tint">
          <p className="text-[15px]">공고문 자격 요건을 그대로 옮겨 계산해요. 조건 다섯 가지만 고르면 바로 결과가 나와요.</p>
          <ButtonLink href="/#quick" className="mt-3">
            조건 고르기
          </ButtonLink>
        </Card>
      </Section>
      {ag.faq && (
        <Section title="자주 묻는 질문">
          <FaqList faq={ag.faq} />
        </Section>
      )}
      <Section title="다른 기관">
        <Chips links={AGENCY_PAGES.filter((o) => o.slug !== ag.slug).map((o) => ({ href: `/agency/${o.slug}`, label: o.name }))} />
      </Section>
    </Container>
  );
}
