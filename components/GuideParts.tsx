import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Shared editorial furniture for guide pages. Plain semantic markup so a guide
 * gets the same verified badge, key-takeaway callout, sourced list and
 * non-advisory disclaimer without hand-rolling the markup on every page.
 */

export function FactCheckedBadge({ children = "Fact-checked for 2026 data" }: { children?: ReactNode }) {
  return <span className="fact-checked">{children}</span>;
}

export function KeyTakeaways({ items, title = "Key takeaways" }: { items: string[]; title?: string }) {
  return (
    <aside className="takeaways" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </aside>
  );
}

export type SourceItem = { label: string; href: string; note?: string; gov?: boolean };

export function SourceList({ items, title = "Official sources" }: { items: SourceItem[]; title?: string }) {
  return (
    <section className="sources-block" aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {items.map((s) => (
          <li key={s.href}>
            <a href={s.href} rel="noopener nofollow" target="_blank">
              {s.label}
            </a>
            {s.gov && <span className="gov-tag">.gov</span>}
            {s.note ? ` — ${s.note}` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FinancialDisclaimer({ extra }: { extra?: ReactNode }) {
  return (
    <div className="disclaimer-card">
      <strong>Financial disclaimer.</strong> This guide is educational and operational
      information, not financial, tax or legal advice, and no advisor-client relationship is
      created. Figures are transcribed from the primary sources listed above and rates or
      brackets change by law. Confirm your own situation with the agency that published the
      figure or a licensed professional in your state. See our{" "}
      <Link href="/editorial-policy">editorial policy</Link> and{" "}
      <Link href="/disclosure">advertising disclosure</Link>.{extra ? <> {extra}</> : null}
    </div>
  );
}
