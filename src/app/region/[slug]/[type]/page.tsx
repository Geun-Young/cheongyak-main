import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { Chips, FaqList, Listing, Section } from "@/components/LandingParts";
import { ButtonLink, Card, Container, PageTitle } from "@/components/ui";
import { getAnnouncements } from "@/lib/data/announcements";
import { REGION_FULL, TYPE_GUIDES, inRegion, ofType, regionBySlug, regionHref, regionTypeHref, typeGuideBySlug, typeHref } from "@/lib/landing";
import { REGIONS } from "@/lib/regions";
import { breadcrumbLd, faqLd } from "@/lib/seo";

async function load(params: Promise<{ slug: string; type: string }>) {
  const p = await params;
  const r = regionBySlug(p.slug);
  const g = typeGuideBySlug(p.type);
  if (!r || !g) return null;
  const items = (await getAnnouncements()).filter((a) => inRegion(a, r) && ofType(a, g.type));
  return { r, g, items };
}

export async function generateMetadata(props: PageProps<"/region/[slug]/[type]">): Promise<Metadata> {
  const d = await load(props.params);
  if (!d) return {};
  const n = REGION_FULL[d.r];
  const title = `${n} ${d.g.type} 공고·자격 (지금 접수 중 ${d.items.length}건)`;
  const description = `${n} ${d.g.type} 공고를 매일 모아요. ${d.g.intro} 내 조건으로 신청 자격과 순위를 무료로 계산하세요.`;
  return {
    title,
    description,
    keywords: [`${n} ${d.g.type}`, `${n}${d.g.type}`, `${d.r} ${d.g.type}`, `${n} ${d.g.type} 공고`, `${n} ${d.g.type} 자격`],
    alternates: { canonical: regionTypeHref(d.r, d.g) },
    openGraph: { title, description, url: regionTypeHref(d.r, d.g) },
    // 지금 접수 중인 공고가 없는 조합은 빈 페이지라 색인하지 않는다(공고가 생기면 자동으로 풀림)
    ...(d.items.length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function RegionTypePage(props: PageProps<"/region/[slug]/[type]">) {
  const d = await load(props.params);
  if (!d) notFound();
  const { r, g, items } = d;
  const n = REGION_FULL[r];
  return (
    <Container className="py-6 md:py-10">
      <JsonLd
        data={breadcrumbLd([
          { name: "홈", path: "/" },
          { name: n, path: regionHref(r) },
          { name: `${n} ${g.type}`, path: regionTypeHref(r, g) },
        ])}
      />
      <JsonLd data={faqLd(g.faq)} />
      <PageTitle title={`${n} ${g.type} 공고`} lead={`${n}에서 지금 접수 중인 ${g.type} 공고 ${items.length}건이에요. 하루 두 번 새로 모아요.`} />

      <Section title={`지금 접수 중 ${items.length}건`}>
        <Listing items={items} empty={`지금 ${n}에 접수 중인 ${g.type} 공고가 없어요. 다른 지역이나 유형을 둘러보세요.`} />
      </Section>

      <Section title={`${g.type}란`}>
        <p>{g.intro}</p>
        <p>{g.who}</p>
        <p>
          <strong className="text-ink">신청하는 곳.</strong> {g.apply}
        </p>
        <Card className="border-brand/30 bg-brand-tint">
          <p className="text-[15px]">조건 다섯 가지만 고르면 {n} {g.type} 공고마다 신청 가능 여부와 순위를 계산해 드려요.</p>
          <ButtonLink href="/#quick" className="mt-3">
            조건 고르기
          </ButtonLink>
        </Card>
      </Section>

      <Section title="자주 묻는 질문">
        <FaqList faq={g.faq} />
      </Section>

      <Section title="더 보기">
        <Chips
          links={[
            { href: typeHref(g), label: `전국 ${g.type}` },
            { href: regionHref(r), label: `${n} 공고 전체` },
            ...REGIONS.filter((o) => o !== r && ["서울", "경기", "인천", "부산", "대구"].includes(o)).map((o) => ({ href: regionTypeHref(o, g), label: `${REGION_FULL[o]} ${g.type}` })),
            ...TYPE_GUIDES.filter((o) => o.slug !== g.slug)
              .slice(0, 5)
              .map((o) => ({ href: regionTypeHref(r, o), label: `${n} ${o.type}` })),
          ]}
        />
      </Section>
    </Container>
  );
}
