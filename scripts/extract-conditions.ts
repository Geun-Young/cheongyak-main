/**
 * announcements.notice_pdf_url이 없는(=아직 PDF를 못 찾은) 공고에 대해:
 *   1) 상세 페이지에서 PDF를 찾아 다운로드
 *   2) Gemini로 자격요건 초안 추출
 *   3) ai_draft(jsonb) + ai_draft_status/confidence/notes에 저장
 * 만든 결과는 절대 supply_units.eligibility 등 실제 판정 칸에 반영하지 않는다 —
 * 관리자가 /admin/announcements/[id]/review 화면에서 검수 후 수동으로 반영한다.
 *
 * 실행: npm run extract:conditions [-- --limit=10] [-- --id=myhome-21160]
 */
import "./lib/load-env";
import { createClient } from "@supabase/supabase-js";
import { fetchNoticePdf } from "../src/lib/ingest/myhome-pdf";
import { fetchYouthNoticePdf } from "../src/lib/ingest/youthhome";
import { fetchShNoticePdf } from "../src/lib/ingest/sh";
import { fetchGhNoticePdf } from "../src/lib/ingest/gh";
import { extractDraftFromPdf, GeminiQuotaExhaustedError } from "../src/lib/ingest/gemini-extract";
import { announcementArea } from "../src/lib/ingest/parse-area";
import { KrAccessError } from "../src/lib/ingest/kr-fetch";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !GEMINI_API_KEY) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / GEMINI_API_KEY 환경변수가 필요해요.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const args = process.argv.slice(2);
const limitArg = args.find((a) => a.startsWith("--limit="));
const idArg = args.find((a) => a.startsWith("--id="));
const limit = limitArg ? Number(limitArg.split("=")[1]) : undefined;
const onlyId = idArg ? idArg.split("=")[1] : undefined;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Row {
  id: string;
  title: string;
  original_url: string;
  source: string | null;
}

async function fetchTargets(): Promise<Row[]> {
  let query = supabase
    .from("announcements")
    .select("id, title, original_url, source")
    .in("ai_draft_status", ["none", "failed"])
    // PDF를 읽어 조건을 뽑는 건 마이홈포털·청년안심주택·SH·GH 공고다 — 청약홈은 구조화된 필드로 판정한다(project.md 32·34번)
    .in("source", ["myhome", "youthhome", "sh", "gh"])
    // 마감된 공고는 아무도 신청할 수 없다 — 하루 한도(모델당 20건)를 거기에 쓰지 않는다.
    // 청년안심주택은 접수가 1~5일이라 처음 수집할 때 마감된 글이 많다(project.md 34번)
    .eq("status", "published")
    .order("apply_end", { ascending: true });

  if (onlyId) query = supabase.from("announcements").select("id, title, original_url, source").eq("id", onlyId);
  if (limit) query = query.limit(limit);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

async function processOne(row: Row): Promise<"extracted" | "no_pdf" | "failed"> {
  const pdf =
    row.source === "youthhome"
      ? await fetchYouthNoticePdf(row.original_url)
      : row.source === "sh"
        ? await fetchShNoticePdf(row.original_url)
        : row.source === "gh"
          ? await fetchGhNoticePdf(row.original_url)
          : await fetchNoticePdf(row.original_url);
  if (!pdf) {
    await supabase
      .from("announcements")
      .update({ ai_draft_status: "failed", ai_draft_error: "공고 상세 페이지에서 첨부 PDF를 찾지 못했어요." })
      .eq("id", row.id);
    return "no_pdf";
  }

  try {
    const draft = await extractDraftFromPdf(GEMINI_API_KEY!, pdf.bytes);
    // 면적은 초안에만 있고 ai_draft는 관리자 전용이라, 추천(㎡당 임대료)이 쓰도록 공고 컬럼에 따로 둔다
    const area = announcementArea(draft.unitsFound.map((u) => u.name ?? ""));
    await supabase
      .from("announcements")
      .update({
        notice_pdf_url: row.original_url, // 원문 상세 URL을 기록(다운로드 자체는 매번 재수행)
        area_label: area.label,
        area_m2: area.m2,
        ai_draft: draft,
        ai_draft_status: "extracted",
        ai_draft_confidence: draft.confidence,
        ai_draft_notes: draft.notes,
        ai_draft_extracted_at: new Date().toISOString(),
        ai_draft_error: null,
      })
      .eq("id", row.id);
    return "extracted";
  } catch (e) {
    // 쿼터 소진은 이 공고의 문제가 아니다 — failed로 기록하면 "PDF에 문제가 있다"는
    // 잘못된 흔적이 남으므로, 상태를 건드리지 않고 그대로 위로 던져 배치를 멈추게 한다.
    // instanceof만 보면 안 된다: 503 재시도를 소진한 뒤 마지막에 429가 나는 경로처럼
    // 원본 에러가 그대로 올라오는 경우가 있어서, 메시지로도 한 번 더 확인한다.
    const message = e instanceof Error ? e.message : String(e);
    if (e instanceof GeminiQuotaExhaustedError || message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      throw new GeminiQuotaExhaustedError(message);
    }

    await supabase
      .from("announcements")
      .update({ ai_draft_status: "failed", ai_draft_error: message.slice(0, 500) })
      .eq("id", row.id);
    return "failed";
  }
}

async function main() {
  const targets = await fetchTargets();
  console.log(`대상 ${targets.length}건`);

  const counts = { extracted: 0, no_pdf: 0, failed: 0 };
  let stoppedByQuota = false;

  for (const [i, row] of targets.entries()) {
    process.stdout.write(`[${i + 1}/${targets.length}] ${row.title.slice(0, 30)}... `);
    try {
      const result = await processOne(row);
      counts[result]++;
      console.log(result);
    } catch (e) {
      if (e instanceof GeminiQuotaExhaustedError) {
        console.log("중단");
        stoppedByQuota = true;
        break;
      }
      // 마이홈포털에 못 닿으면 남은 공고도 전부 같은 이유로 실패한다. 공고 탓이 아니니 기록하지 않고 멈춘다
      if (e instanceof KrAccessError) {
        console.log(`중단 — ${e.message}`);
        process.exitCode = 1;
        break;
      }
      counts.failed++;
      console.log("failed (unexpected):", e instanceof Error ? e.message : e);
    }
    // 마이홈포털(PDF 다운로드)과 Gemini 양쪽에 부담을 덜 준다.
    // Gemini 한도는 분당이 아니라 하루 단위(모델당 20건)라 길게 기다릴 이유는 없다.
    await sleep(1500);
  }

  console.log("완료:", counts);
  if (stoppedByQuota) {
    console.log(
      "\n오늘 쓸 수 있는 Gemini 무료 한도를 다 썼어요(모델당 하루 20건, 후보 모델을 전부 소진).\n" +
        "내일 같은 명령을 다시 실행하면 남은 건부터 이어서 처리해요.",
    );
  }
}

main().catch((e) => {
  console.error("스크립트 실패:", e.message ?? e);
  process.exit(1);
});
