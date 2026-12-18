import Head from "next/head";
import Link from "next/link";
import GuideChart, { type ChartSpec } from "./GuideChart";
import { FactCheckedBadge, KeyTakeaways, SourceList, FinancialDisclaimer, type SourceItem } from "./GuideParts";
import { SITE_URL, SITE_NAME } from "../lib/tools";
import { CONTENT_DATES } from "../lib/content-dates";

/**
 * Doc-driven guide shell. Every flagship guide is a data object rendered through
 * this one component, so the hero, key-takeaway card, zebra tables, .gov source
 * block, disclaimer, breadcrumb and Article + FAQPage JSON-LD are identical on
 * all of them — a guide cannot ship missing its sources because it forgot the
 * markup; it can only omit the field, which is a type error in the page file.
 */

export type DocSection = {
  h2: string;
  paras?: string[];
  bullets?: string[];
  table?: { head: string[]; rows: (string | number)[][]; note?: string };
};

export type GuideDocModel = {
  /** Path after /guides/ — also the canonical slug. */
  slug: string;
  /** Browser title, without the brand suffix. */
  title: string;
  /** On-page H1. */
  h1: string;
  description: string;
  eyebrow: string;
  lede: string;
  /** ISO date this content was published. */
  datePublished?: string;
  art: { src: string; alt: string; width: number; height: number };
  takeaways: string[];
  chart: ChartSpec;
  sections: DocSection[];
  faq: { q: string; a: string }[];
  sources: SourceItem[];
  related: { href: string; label: string; why: string }[];
};

function longDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
    "August", "September", "October", "November", "December"];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export default function GuideDoc({ doc }: { doc: GuideDocModel }) {
  const url = `${SITE_URL}/guides/${doc.slug}`;
  const updatedIso = CONTENT_DATES.guides;
  const publishedIso = doc.datePublished || updatedIso;

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: doc.h1,
        description: doc.description,
        inLanguage: "en-US",
        datePublished: publishedIso,
        dateModified: updatedIso,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: SITE_URL,
          logo: { "@type": "ImageObject", url: `${SITE_URL}/og.png` },
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: doc.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
          { "@type": "ListItem", position: 3, name: doc.h1, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <Head>
        <title>{doc.title} | US Money HQ</title>
        <meta name="description" content={doc.description} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="article" />
        <meta property="og:title" content={doc.title} />
        <meta property="og:description" content={doc.description} />
        <meta property="og:url" content={url} />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </Head>

      <section className="guide-hero">
        <div className="container">
          <div className="guide-hero-inner">
            <div>
              <span className="hero-eyebrow">{doc.eyebrow}</span>
              <h1>{doc.h1}</h1>
              <p className="lede">{doc.lede}</p>
              <div className="guide-meta">
                <FactCheckedBadge>Fact-checked for 2026 data</FactCheckedBadge>
                <span>
                  By Yasir Ali Mushtaq · Updated {longDate(updatedIso)} ·{" "}
                  <Link href="/methodology">Methodology &amp; sources</Link>
                </span>
              </div>
            </div>
            <img src={doc.art.src} width={doc.art.width} height={doc.art.height} alt={doc.art.alt} />
          </div>
        </div>
      </section>

      <main className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span aria-hidden="true">›</span>{" "}
          <Link href="/guides">Guides</Link> <span aria-hidden="true">›</span>{" "}
          <span>{doc.h1}</span>
        </nav>

        <article className="guide-article">
          <KeyTakeaways items={doc.takeaways} />

          <GuideChart spec={doc.chart} />

          {doc.sections.map((s) => (
            <section key={s.h2}>
              <h2>{s.h2}</h2>
              {s.paras && s.paras.map((p, i) => <p key={i}>{p}</p>)}
              {s.bullets && (
                <ul>
                  {s.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {s.table && (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        {s.table.head.map((h) => (
                          <th key={h}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {s.table.rows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((cell, ci) => (
                            <td key={ci}>{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {s.table.note && <p className="note">{s.table.note}</p>}
                </div>
              )}
            </section>
          ))}

          <h2>Frequently asked questions</h2>
          {doc.faq.map((f) => (
            <div key={f.q} className="faq">
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}

          <SourceList title="Official sources" items={doc.sources} />

          <div className="next-step">
            <h2>Run your own numbers</h2>
            <ul style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}>
              {doc.related.map((r) => (
                <li key={r.href} style={{ marginBottom: 10 }}>
                  <Link href={r.href}>
                    {r.label} &rarr;
                  </Link>
                  <span className="note" style={{ display: "block", marginTop: 2 }}>
                    {r.why}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <FinancialDisclaimer />

          <p className="note last-reviewed">
            Last reviewed {longDate(updatedIso)} against the sources above. If something here is
            wrong, <Link href="/contact">tell us</Link> and we correct it and date the correction.
          </p>
        </article>
      </main>
    </>
  );
}
