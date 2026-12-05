import type { Metadata } from "next";
import { connection } from "next/server";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { KEYWORDS, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo";

// 검색엔진 소유 확인 코드(메타 태그). 공개돼도 되는 값이다. ~/tools/google-api/search-engines.mjs codes 로 발급
const GOOGLE_VERIFY = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const BING_VERIFY = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
// 네이버 서치어드바이저는 API가 없어 사이트 등록 화면에서 받은 값을 넣는다
const NAVER_VERIFY = process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION;

const DEFAULT_TITLE = "청약순위계산기 · LH 임대주택·행복주택·청년안심주택 공고와 자격·순위 계산";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | 청약순위계산기",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: KEYWORDS,
  alternates: { canonical: "/" },
  openGraph: { siteName: SITE_NAME, locale: "ko_KR", type: "website", url: "/", title: DEFAULT_TITLE, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: DEFAULT_TITLE, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false, email: false, address: false },
  verification: {
    ...(GOOGLE_VERIFY ? { google: GOOGLE_VERIFY } : {}),
    other: {
      ...(BING_VERIFY ? { "msvalidate.01": BING_VERIFY } : {}),
      ...(NAVER_VERIFY ? { "naver-site-verification": NAVER_VERIFY } : {}),
    },
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // 목업 데이터가 "오늘" 기준 상대 날짜라, 빌드 시점에 굳히면 서버·클라이언트 값이 어긋난다.
  // 요청 시점에 렌더하도록 한다. 실제 데이터 연동 후에는 페이지별 캐시 전략으로 바꿀 것.
  await connection();
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full flex flex-col pb-16 md:pb-0">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <MobileTabBar />
        {/* OMARU 공용 방문 통계(omaru.kr/admin). 경로만 보내고 ?쿼리는 안 보낸다 */}
        <script async src="https://omaru.kr/t.js" />
      </body>
    </html>
  );
}
