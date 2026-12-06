/**
 * GH(경기주택도시공사) 주택 청약·임대센터(apply.gh.or.kr) 임대 모집공고 연동(project.md 43번).
 *
 * GH 임대(경기행복주택·국민임대·장기전세·통합공공임대·매입임대)는 마이홈포털 API에 실리지 않는다(DB에 GH 임대 0건,
 * GH 분양 2건만 청약홈으로 들어옴). 공개 API가 없어서 게시판 화면을 읽는다. 로그인 없이 GET으로 열린다:
 *   목록: {ORIGIN}/sb/sr/{board}/selectPbancRentHouseList.do?pageIndex=N   (10건씩 최신순)
 *     board = sr7150(임대주택) · sr7155(매입임대)
 *     칸: 번호 | 유형 | 공고명(a[data-pbancNo][data-pbancKndCd]) | 지역 | 첨부 | 공고일 | 마감일 | 상태 | 경쟁률
 *   상세: {ORIGIN}/sb/sr/{board}/selectPbancDetailView.do?previewYn=N&pbancNo=&pbancKndCd=
 *     sr7150: 지구(탭)마다 표 하나(지구명·소재지·전용면적·모집호수·입주예정월) + "온라인접수기간 : 2026.12.14 10:00 ~ 2026.12.17 16:00"
 *     sr7155: 지구 표가 없고 안내사항 글에 "□ 접수기간 ○ 1순위 : 26.12.09.(수) ..."
 *   첨부: https://apply-cdn.gh.or.kr/sr/{board}/selectFileDown.do?... (PDF 바이너리, 상세 HTML에 링크가 그대로 있다)
 *
 * 거르는 규칙:
 *  - 마감일이 "-"인 글(운영기관이 직접 모집하는 특화형 매입임대·창업특화주택)은 접수 기간을 줄 수 없어 뺀다.
 *  - "공공임대" 칸의 분양전환·매각 공고는 임대 모집이 아니라 뺀다.
 *  - 정정공고는 같은 제목의 원래 공고와 하나로 친다(번호가 큰 쪽 = 나중 글을 쓴다).
 */
import type { HousingType } from "@/lib/types";
import { KrAccessError, directThenRelay } from "./kr-fetch";
import { simpleHash, type IngestedAnnouncement, type IngestedUnit } from "./myhome";
import { contentText, kstToday, monthDay } from "./notice-text";

export const SOURCE = "gh" as const;

const ORIGIN = "https://apply.gh.or.kr";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
const BOARDS = ["sr7150", "sr7155"] as const;
type Board = (typeof BOARDS)[number];

/** GH 공고는 공고 뒤 1~3주에 접수가 열린다. 마감 처리는 자동 마감이 맡으니 최근 공고만 본다 */
const LOOKBACK_DAYS = 60;
const MAX_PAGES = 6;

/** 목록 "유형" 칸 → 우리 주택 유형. 없으면 수집하지 않음 */
const TYPE_OF: Record<string, HousingType> = {
  행복주택: "행복주택",
  국민임대: "국민임대",
  영구임대: "영구임대",
  장기전세: "장기전세",
  통합공공임대: "통합공공임대",
  매입임대: "매입임대",
  전세임대: "전세임대",
};

const NOT_RECRUIT = /매각|분양전환|당첨자|발표|결과|계약\s*안내|서류\s*제출\s*안내/;
const OPERATOR_RUN = /운영기관|협동조합|사회주택/;

interface ListRow {
  board: Board;
  pbancNo: string;
  kndCd: string;
  typeLabel: string;
  title: string;
  area: string;
  /** 공고일 YYYY-MM-DD */
  date: string;
  /** 마감일 YYYY-MM-DD, 없으면 null("-") */
  end: string | null;
}

interface District {
  name: string;
  address: string | null;
  areaLabel: string | null;
  units: number;
  moveIn: string | null;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function getText(url: string, maxRetries = 3): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await directThenRelay(url, { headers: { "User-Agent": UA } });
      if (res.status === 403) throw new KrAccessError("GH 청약센터가 접속을 막았어요(403).");
      if (!res.ok) throw new Error(`GH 응답 오류: ${res.status}`);
      return await res.text();
    } catch (e) {
      if (e instanceof KrAccessError) throw e;
      lastError = e;
      if (attempt < maxRetries) await sleep(2000 * attempt);
    }
  }
  throw lastError;
}

export function detailUrl(board: Board, pbancNo: string, kndCd: string): string {
  return `${ORIGIN}/sb/sr/${board}/selectPbancDetailView.do?previewYn=N&pbancNo=${pbancNo}&pbancKndCd=${kndCd}`;
}

function parseList(html: string, board: Board): ListRow[] {
  const tbody = html.split("<tbody")[1]?.split("</tbody>")[0] ?? "";
  return tbody
    .split("<tr")
    .slice(1)
    .map((tr) => {
      const pbancNo = tr.match(/data-pbancNo="(\d+)"/)?.[1];
      const kndCd = tr.match(/data-pbancKndCd="(\d+)"/)?.[1] ?? "01";
      // 이 게시판은 </td>를 빼먹은 칸이 있어서 <td 기준으로 자른다
      const cells = tr.split(/<td[^>]*>/).slice(1).map((c) => contentText(c));
      const dates = cells.map((c) => c.match(/^(\d{4}-\d{2}-\d{2})$/)?.[1] ?? null);
      const date = dates[5];
      if (!pbancNo || !cells[2] || !date) return null;
      return { board, pbancNo, kndCd, typeLabel: cells[1], title: cells[2], area: cells[3] ?? "", date, end: dates[6] };
    })
    .filter((r): r is ListRow => r !== null);
}

/** 상세 표의 <th>라벨</th><td>값</td> 쌍 */
function cellsByLabel(html: string): [string, string][] {
  return [...html.matchAll(/<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => [contentText(m[1]), contentText(m[2])]);
}

function parseDistricts(html: string): District[] {
  const blocks = html.split(/<div id="tab\d+"/).slice(1);
  const out: District[] = [];
  for (const b of blocks) {
    const end = b.indexOf("단지 관련 이미지");
    const pairs = cellsByLabel(end > 0 ? b.slice(0, end) : b.slice(0, 4000));
    const get = (label: string) => pairs.find(([k]) => k.startsWith(label))?.[1] || null;
    const name = get("지구명");
    if (!name) continue;
    const area = get("전용면적");
    const [lo, hi] = (area ?? "").split("~").map((s) => Number(s.trim()));
    const fmt = (n: number) => String(Math.round(n * 100) / 100);
    out.push({
      name,
      address: get("소재지")?.replace(/\s*지도보기\s*$/, "") || null,
      areaLabel: lo ? (hi && Math.abs(hi - lo) > 0.01 ? `${fmt(lo)}~${fmt(hi)}㎡` : `${fmt(lo)}㎡`) : null,
      units: Number((get("모집호수") ?? "").replace(/[^\d]/g, "")) || 0,
      moveIn: get("입주예정월"),
    });
  }
  return out;
}

const iso = (y: string, m: string, d: string) => `${y.length === 2 ? `20${y}` : y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;

/** 접수 기간. 임대주택 게시판은 "온라인/현장접수기간 : 2026.12.14 10:00 ~ 2026.12.17 16:00", 매입임대는 안내 글의 "접수기간 ○ 1순위 : 26.12.09.(수)" */
function parsePeriod(text: string): [string, string] | null {
  const ranges = [...text.matchAll(/(?:온라인|현장|인터넷)?\s*접수\s*기간\s*:\s*(\d{4})\.(\d{1,2})\.(\d{1,2})[^~]*~\s*(\d{4})\.(\d{1,2})\.(\d{1,2})/g)].map(
    (m) => [iso(m[1], m[2], m[3]), iso(m[4], m[5], m[6])] as [string, string],
  );
  if (ranges.length) return [ranges.map((r) => r[0]).sort()[0], ranges.map((r) => r[1]).sort().at(-1)!];
  const after = text.split(/접수\s*기간/)[1];
  if (!after) return null;
  const dates = [...after.slice(0, 300).matchAll(/(\d{4}|\d{2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})/g)].map((m) => iso(m[1], m[2], m[3]));
  return dates.length ? [dates[0], dates.at(-1)!] : null;
}

/** "경기도 남양주시 다산동 ..." → "남양주시" (용인·수원처럼 구가 있는 시도 시까지만) */
function cityOf(address: string | null | undefined): string | null {
  return address?.match(/경기도\s+([가-힣]+(?:시|군))/)?.[1] ?? null;
}

interface PdfLink {
  url: string;
  name: string;
}

function parsePdfLinks(html: string): PdfLink[] {
  return [...html.matchAll(/href="(https:\/\/apply-cdn\.gh\.or\.kr\/[^"]*selectFileDown\.do[^"]*)"[^>]*>\s*([^<]+)/g)]
    .map((m) => ({ url: m[1].replace(/&amp;/g, "&"), name: m[2].replace(/\s*\(\d+\s*Byte\)\s*$/, "").trim() }))
    .filter((f) => /\.pdf$/i.test(f.name));
}

/** "2027.04" → "2027년 4월 입주 예정", "별도안내" → "입주 시기는 별도 안내" */
function moveInText(v: string | null): string | undefined {
  if (!v) return undefined;
  const m = v.match(/^(\d{4})\.(\d{1,2})$/);
  if (m) return `${m[1]}년 ${Number(m[2])}월 입주 예정`;
  return /별도/.test(v) ? "입주 시기는 별도 안내" : v;
}

function cleanName(title: string): string {
  return title
    .replace(/^\s*\[[^\]]*\]\s*/, "")
    .replace(/\s*(?:입주자|예비입주자)?\s*(?:및\s*(?:예비)?입주자\s*)?(?:추가\s*)?모집\s*(?:공고(?:문)?)?\s*$/, "")
    .trim();
}

function toIngested(row: ListRow, html: string, housingType: HousingType): IngestedAnnouncement {
  const title = row.title.replace(/^\s*\[정정공고\]\s*/, "").trim();
  const text = contentText(html.slice(html.indexOf("sub_content")));
  const announced = text.match(/공고일\s*(\d{4})\.(\d{1,2})\.(\d{1,2})/);
  const announcedAt = announced ? iso(announced[1], announced[2], announced[3]) : row.date;

  const period = parsePeriod(text);
  const applyEnd = row.end ?? period?.[1] ?? row.date;
  const applyStart = period && period[0] <= applyEnd ? period[0] : announcedAt;

  const districts = parseDistricts(html);
  const name = cleanName(title) || title;
  // 지구가 하나면 공고 제목에서 이름을 딴다 — GH 지구명은 내부 사업명("재건축 매입임대(의정부 송산) 49형")이라 장기전세 공고에서 헷갈린다
  const units: IngestedUnit[] = (districts.length ? districts : [{ name, address: null, areaLabel: null, units: 0, moveIn: null }]).map((d, i) => ({
    id: `${SOURCE}-${row.pbancNo}-u${i + 1}`,
    name: districts.length > 1 ? d.name : name,
    housingType,
    rankingMethod: "순위+가점",
    unitsCount: d.units,
    address: d.address ?? undefined,
    rentNote: undefined,
    moveIn: moveInText(d.moveIn),
    summary: undefined,
    eligibility: [],
    tiers: [],
    scoreRules: [],
    active: true,
    sourceHash: simpleHash([d.name, d.address, d.units, d.areaLabel, d.moveIn, housingType].join("|")),
  }));
  const total = units.reduce((s, u) => s + u.unitsCount, 0);

  const cities = [...new Set(districts.map((d) => cityOf(d.address)).filter((c): c is string => !!c))];
  const listCity = /[시군]$/.test(row.area) ? row.area : null;
  const city = cities.length === 1 ? cities[0] : cities.length === 0 ? listCity : null;
  const where = city ? `경기 ${city}` : cities.length > 1 ? `경기 ${cities.length}개 시군` : "경기도";
  const waitlist = /예비/.test(title) && !/입주자\s*및\s*예비/.test(title);
  const pdfName = parsePdfLinks(html)[0]?.name ?? "";

  const autoSummary = [
    `GH(경기주택도시공사)가 ${where}에 공급하는 ${housingType}${total ? ` ${total.toLocaleString("ko-KR")}세대` : ""}예요.`,
    ...(districts.length > 1 ? [`${districts.length}개 단지를 한 번에 모집해요: ${districts.slice(0, 6).map((d) => d.name).join(", ")}${districts.length > 6 ? " 등" : ""}.`] : []),
    applyStart === applyEnd ? `접수는 ${monthDay(applyStart)}이에요.` : `접수는 ${monthDay(applyStart)}부터 ${monthDay(applyEnd)}까지예요.`,
    ...(period ? [] : ["접수 시작일을 본문에서 읽지 못했어요. 원문 공고에서 꼭 확인하세요."]),
    ...(waitlist ? ["지금 빈집이 아니라, 빈집이 생기면 들어갈 예비입주자(대기자)를 뽑는 모집이에요."] : []),
    ...(/추가\s*모집|잔여/.test(title) ? ["앞선 모집에서 남은 세대를 다시 모집하는 공고예요."] : []),
    "자격 조건(소득·자산·무주택 등)은 원문 공고문에서 확인하세요.",
  ];

  return {
    id: `${SOURCE}-${row.pbancNo}`,
    title,
    agency: { code: "GH", name: "GH 경기주택도시공사" },
    housingType,
    region: "경기",
    district: city ? `경기도 ${city}` : "경기도",
    units: total,
    summary: null,
    announcedAt,
    applyStart,
    applyEnd,
    originalUrl: detailUrl(row.board, row.pbancNo, row.kndCd),
    originalUrlKind: "notice",
    rankingMethod: "순위+가점",
    reviewStatus: "pending",
    status: "published",
    supplyUnits: units,
    source: SOURCE,
    sourceId: row.pbancNo,
    requestCount: 0,
    autoSummary,
    sourceHash: simpleHash([title, applyStart, applyEnd, units.map((u) => u.sourceHash).join(","), pdfName].join("|")),
  };
}

export interface GhFetchReport {
  announcements: IngestedAnnouncement[];
  /** 모집공고로 보이지만 유형을 못 정했거나 운영기관 모집이라 뺀 제목 */
  skipped: string[];
}

/** 최근 LOOKBACK_DAYS일 안에 올라온 GH 임대 모집공고를 가져온다 */
export async function fetchGhAnnouncements(): Promise<GhFetchReport> {
  const cutoff = new Date(Date.parse(`${kstToday()}T00:00:00Z`) - LOOKBACK_DAYS * 86_400_000).toISOString().slice(0, 10);
  const rows: ListRow[] = [];
  for (const board of BOARDS) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const html = await getText(`${ORIGIN}/sb/sr/${board}/selectPbancRentHouseList.do?pageIndex=${page}`);
      const pageRows = parseList(html, board);
      if (pageRows.length === 0) {
        if (page === 1) throw new Error(`GH ${board} 목록을 읽지 못했어요(형식이 바뀌었을 수 있어요).`);
        break;
      }
      rows.push(...pageRows);
      if (pageRows[pageRows.length - 1].date < cutoff) break;
      await sleep(500);
    }
  }

  // 정정공고는 원래 공고와 같은 글로 본다 — 제목이 같으면 번호가 큰(나중) 글만 남긴다
  const latest = new Map<string, ListRow>();
  for (const r of rows) {
    if (r.date < cutoff) continue;
    const key = `${r.board}|${r.title.replace(/^\s*\[정정공고\]\s*/, "").trim()}`;
    const prev = latest.get(key);
    if (!prev || Number(r.pbancNo) > Number(prev.pbancNo)) latest.set(key, r);
  }

  const announcements: IngestedAnnouncement[] = [];
  const skipped: string[] = [];
  for (const row of latest.values()) {
    if (NOT_RECRUIT.test(row.title)) continue;
    const type = TYPE_OF[row.typeLabel];
    if (!type || !row.end || OPERATOR_RUN.test(row.title)) {
      skipped.push(`[${row.typeLabel}] ${row.title}`);
      continue;
    }
    const html = await getText(detailUrl(row.board, row.pbancNo, row.kndCd));
    announcements.push(toIngested(row, html, type));
    await sleep(400);
  }
  return { announcements, skipped };
}

/** 상세 페이지 첨부에서 공고문 PDF를 받는다(이름에 "공고"가 든 PDF 우선, 포스터는 뒤로) */
export async function fetchGhNoticePdf(pageUrl: string): Promise<{ bytes: Buffer; filename: string } | null> {
  const pdfs = parsePdfLinks(await getText(pageUrl));
  const pick = pdfs.find((f) => /공고/.test(f.name) && !/포스터/.test(f.name)) ?? pdfs.find((f) => !/포스터/.test(f.name)) ?? pdfs[0];
  if (!pick) return null;
  const res = await directThenRelay(pick.url, { headers: { "User-Agent": UA } });
  if (res.status === 403) throw new KrAccessError("GH 청약센터가 접속을 막았어요(403).");
  if (!res.ok) return null;
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.subarray(0, 4).toString("latin1") !== "%PDF") return null;
  return { bytes, filename: pick.name };
}
