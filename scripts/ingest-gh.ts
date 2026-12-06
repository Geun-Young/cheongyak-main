/**
 * GH 주택 청약·임대센터(apply.gh.or.kr) 임대 모집공고를 가져와 Supabase에 반영한다(project.md 43번).
 * 흐름은 다른 출처와 같다(scripts/lib/run-ingest.ts). 유형을 못 정했거나 운영기관 모집이라 뺀 제목은 로그에 남긴다.
 *
 * 실행: npm run ingest:gh   (해외에서 막히면 KR_RELAY=supabase)
 */
import "./lib/load-env";
import { fetchGhAnnouncements, SOURCE } from "../src/lib/ingest/gh";
import { runIngest } from "./lib/run-ingest";

runIngest({
  source: SOURCE,
  label: "GH 청약센터",
  fetch: async () => {
    const { announcements, skipped } = await fetchGhAnnouncements();
    if (skipped.length > 0) console.log(`유형을 정할 수 없거나 운영기관이 모집해서 뺀 공고 ${skipped.length}건:\n  ${skipped.join("\n  ")}`);
    return announcements;
  },
}).catch((e) => {
  console.error("수집 실패:", e.message ?? e);
  process.exit(1);
});
