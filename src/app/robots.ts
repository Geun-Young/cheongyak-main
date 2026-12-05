import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** AI 검색·답변 엔진 크롤러. 공고·계산기 내용이 AI 답변에 인용되도록 명시적으로 허용한다 */
const AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "Yeti",
  "Daumoa",
  "meta-externalagent",
  "Amazonbot",
  "DuckAssistBot",
  "cohere-ai",
  "MistralAI-User",
];

/** 로그인한 사람만 쓰는 화면·관리자·API 는 색인하지 않는다 */
const PRIVATE = ["/admin", "/api/", "/auth/", "/me", "/dashboard", "/onboarding", "/notifications", "/login", "/signup"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: "/", disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
