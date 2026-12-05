import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnouncementsView } from "@/components/AnnouncementsView";
import { getAnnouncements } from "@/lib/data/announcements";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "LH 임대주택·행복주택·청년안심주택 공고 모아보기 (오늘 접수 중)",
  description:
    "LH·SH·GH 임대주택, 행복주택, 국민임대, 청년안심주택, 매입임대, 전세임대, 공공·민영 분양까지 지금 접수 중인 공고를 하루 두 번 모아요. 지역·유형으로 골라 보고 내 신청 자격과 순위를 바로 계산하세요.",
  keywords: ["LH 임대주택", "행복주택", "청년안심주택", "LH 행복주택", "국민임대", "공공임대주택", "청년임대주택", "SH 청약", "LH 청약", "청약 일정"],
  alternates: { canonical: "/announcements" },
};

export default async function AnnouncementsPage() {
  const items = await getAnnouncements();
  return (
    <Suspense fallback={<Container className="py-10 text-ink-3">공고를 불러오는 중이에요.</Container>}>
      <AnnouncementsView items={items} />
    </Suspense>
  );
}
