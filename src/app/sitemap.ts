import type { MetadataRoute } from "next";
import { getPublicAnnouncementList } from "@/lib/data/public-announcements";
import { abs } from "@/lib/seo";
import { AGENCY_PAGES, TYPE_GUIDES, regionHref, regionTypeHref, typeHref } from "@/lib/landing";
import { REGIONS } from "@/lib/regions";
import type { Region } from "@/lib/types";

// 공고는 하루 두 번 새로 들어오므로 한 시간마다 다시 만든다
export const revalidate = 3600;

// 고정 화면 내용이 크게 바뀌면 이 날짜를 올린다
const UPDATED = new Date("2026-12-05");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    { url: abs("/"), lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: abs("/announcements"), lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: abs("/tools/gajeom"), lastModified: UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: abs("/tools/income"), lastModified: UPDATED, changeFrequency: "monthly", priority: 0.8 },
    { url: abs("/llms.txt"), lastModified: new Date(), changeFrequency: "daily", priority: 0.3 },
    { url: abs("/privacy"), lastModified: UPDATED, changeFrequency: "yearly", priority: 0.2 },
    { url: abs("/terms"), lastModified: UPDATED, changeFrequency: "yearly", priority: 0.2 },
  ];
  let list: Awaited<ReturnType<typeof getPublicAnnouncementList>> = [];
  try {
    list = await getPublicAnnouncementList();
  } catch {
    // DB가 잠깐 안 되면 고정 화면만이라도 낸다
  }
  const now = new Date();
  const daily = (path: string, priority: number) => ({ url: abs(path), lastModified: now, changeFrequency: "daily" as const, priority });
  // 지역×유형은 지금 접수 중 공고가 있는 조합만(빈 조합은 페이지에서 noindex)
  const combos = new Set(list.filter((a) => a.region).map((a) => `${a.region}|${a.housing_type}`));
  const landing = [
    daily("/housing", 0.8),
    ...TYPE_GUIDES.map((g) => daily(typeHref(g), 0.8)),
    daily("/region", 0.8),
    ...REGIONS.map((r) => daily(regionHref(r), 0.8)),
    ...REGIONS.flatMap((r) => TYPE_GUIDES.filter((g) => combos.has(`${r}|${g.type}`)).map((g) => daily(regionTypeHref(r as Region, g), 0.7))),
    ...AGENCY_PAGES.map((a) => daily(`/agency/${a.slug}`, 0.8)),
  ];
  return [
    ...fixed,
    ...landing,
    ...list.map((a) => ({
      url: abs(`/announcements/${encodeURIComponent(a.id)}`),
      lastModified: new Date(a.updated_at ?? a.announced_at),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
