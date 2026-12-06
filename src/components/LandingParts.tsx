import Link from "next/link";
import type { ReactNode } from "react";
import { AnnouncementRow } from "@/components/AnnouncementRow";
import { ButtonLink, Card } from "@/components/ui";
import type { Announcement } from "@/lib/types";

/** 모아보기 페이지의 공고 목록 */
export function Listing({ items, empty }: { items: Announcement[]; empty: ReactNode }) {
  if (!items.length)
    return (
      <Card className="mt-4">
        <p className="text-[15px] leading-relaxed text-ink-2">{empty}</p>
        <ButtonLink href="/announcements" variant="secondary" className="mt-4">
          접수 중인 공고 전체 보기
        </ButtonLink>
      </Card>
    );
  return (
    <Card padded={false} className="mt-4 divide-y divide-line overflow-hidden">
      {items.map((a) => (
        <AnnouncementRow key={a.id} a={a} />
      ))}
    </Card>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-extrabold text-ink">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-[15px] leading-relaxed text-ink-2">{children}</div>
    </section>
  );
}

export function FaqList({ faq }: { faq: { q: string; a: string }[] }) {
  return (
    <dl className="grid gap-3">
      {faq.map((f) => (
        <Card key={f.q}>
          <dt className="text-[16px] font-bold text-ink">{f.q}</dt>
          <dd className="mt-1.5 text-[15px] leading-relaxed text-ink-2">{f.a}</dd>
        </Card>
      ))}
    </dl>
  );
}

export function Chips({ links }: { links: { href: string; label: string; count?: number }[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-[14px] font-semibold text-ink-2 hover:border-brand hover:text-brand">
            {l.label}
            {l.count !== undefined && <span className="tnum text-ink-3">{l.count}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
