import { createClient } from "@supabase/supabase-js";

/**
 * 사이트맵·llms.txt 용: 접수 중이거나 곧 시작하는 공개 공고의 id·제목·유형·지역·마감일.
 * 쿠키가 필요 없는 익명 클라이언트로 읽는다(RLS가 published 만 보여 준다).
 */
export async function getPublicAnnouncementList() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const todayKst = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from("announcements")
    .select("id,title,housing_type,region,agency_code,district,apply_start,apply_end,updated_at,announced_at")
    .eq("status", "published")
    .gte("apply_end", todayKst)
    .order("apply_end", { ascending: true })
    .limit(2000);
  if (error) throw error;
  return data ?? [];
}
