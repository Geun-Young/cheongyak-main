import type { MetadataRoute } from "next";
import { getPublicAnnouncementList } from "@/lib/data/public-announcements";
import { abs } from "@/lib/seo";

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
  return [
    ...fixed,
    ...list.map((a) => ({
      url: abs(`/announcements/${encodeURIComponent(a.id)}`),
      lastModified: new Date(a.updated_at ?? a.announced_at),
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
