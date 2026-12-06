import { getPublicAnnouncementList } from "@/lib/data/public-announcements";
import { SITE_DESCRIPTION, SITE_NAME, abs } from "@/lib/seo";

// 공고는 하루 두 번 새로 들어오므로 사이트맵처럼 한 시간마다 다시 만든다
export const revalidate = 3600;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dot = (iso: string | null) => (iso ? iso.slice(0, 10).replace(/-/g, ".") : "");

/** /rss.xml: 네이버 서치어드바이저 RSS 제출용. 접수 중·접수 예정 공고를 새로 올라온 순으로 */
export async function GET() {
  let list: Awaited<ReturnType<typeof getPublicAnnouncementList>> = [];
  try {
    list = await getPublicAnnouncementList();
  } catch {
    // DB가 잠깐 안 되면 빈 피드라도 낸다
  }
  const items = [...list].sort((a, b) => (b.announced_at ?? "").localeCompare(a.announced_at ?? "")).slice(0, 200);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>${esc(`${SITE_NAME}: 오늘 접수 중인 공공주택 공고`)}</title>
<link>${abs("/")}</link>
<description>${esc(SITE_DESCRIPTION)}</description>
<language>ko</language>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items
  .map((a) => {
    const url = abs(`/announcements/${a.id}`);
    const where = [a.region, a.district].filter(Boolean).join(" ");
    const desc = `${where ? `${where} · ` : ""}${a.housing_type} · 접수 ${dot(a.apply_start)} ~ ${dot(a.apply_end)}`;
    const date = new Date(a.announced_at ?? a.updated_at ?? Date.now()).toUTCString();
    return `<item><title>${esc(a.title)}</title><link>${url}</link><guid>${url}</guid><description>${esc(desc)}</description><pubDate>${date}</pubDate></item>`;
  })
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
