import Head from "next/head";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { TOOLS, SITE_URL, SITE_NAME, SITE_DESC } from "../lib/tools";
import { IN_SCOPE_TOOLS } from "../lib/topical";
import { CATEGORIES, categorize } from "../lib/categories";
import { ORGANIZATION_NODE } from "../lib/pageSchema";

/**
 * The homepage's own description. Deliberately not SITE_DESC: that one describes the
 * site as a whole including the non-finance tools, and this page now leads with the
 * money product. A search result should promise what the page delivers.
 */
const HOMEPAGE_DESC =
  "Free US calculators for take-home pay, federal and state tax, mortgage payments, " +
  "debt payoff and retirement. State-specific, sourced from IRS, SSA and state " +
  "revenue figures, with the formula and exclusions shown beside every result.";

/** The five calculators a first-time visitor is most likely to need. */
const QUICK_LAUNCH = [
  { slug: "paycheck-calculator", kicker: "Paycheck", title: "Paycheck Calculator", blurb: "Net pay per check after federal, FICA and state tax." },
  { slug: "mortgage-calculator", kicker: "Housing", title: "Mortgage Calculator", blurb: "Monthly payment, total interest and amortization." },
  { slug: "high-yield-savings-calculator", kicker: "Savings", title: "High-Yield Savings", blurb: "What a real APY earns versus the national average." },
  { slug: "debt-avalanche-vs-snowball", kicker: "Debt", title: "Avalanche vs Snowball", blurb: "Which payoff order clears debt faster and cheaper." },
  { slug: "roth-ira-vs-401k-calculator", kicker: "Retirement", title: "Roth vs 401(k)", blurb: "After-tax value of each account at retirement." },
];

/** Featured editorial — each card carries its own bespoke SVG, not a stock image. */
const FEATURED_GUIDES = [
  {
    href: "/guides/irs-2026-brackets",
    title: "2026 Tax Brackets, Read From the Source",
    desc: "Every 2026 bracket threshold and standard deduction, transcribed from IRS Rev. Proc. 2025-32 and reconciled against each bracket's own tax figure.",
    art: "/art/cat-taxes-paycheck.svg",
    alt: "Paycheck breakdown graphic: take-home pay split into federal tax and FICA",
  },
  {
    href: "/guides/best-high-yield-savings-2026",
    title: "What a High-Yield Savings Account Actually Earns",
    desc: "The APY math, the FDIC coverage limit, and why the gap against a national-average account compounds.",
    art: "/art/cat-banking-savings.svg",
    alt: "Chart graphic comparing a high-yield savings balance against the national average",
  },
  {
    href: "/guides/debt-payoff-guide",
    title: "The Fastest Way to Pay Off Debt",
    desc: "Avalanche against snowball, what an extra payment actually removes, and which method you will stick to.",
    art: "/art/cat-credit-debt.svg",
    alt: "Chart graphic comparing avalanche and snowball debt payoff curves",
  },
  {
    href: "/guides/401k-guide",
    title: "The 401(k) Guide",
    desc: "Employer match, 2026 contribution limits, and traditional versus Roth in after-tax dollars.",
    art: "/art/cat-investing-retirement.svg",
    alt: "Chart graphic showing compounding growth with an employer match",
  },
];

/** Homepage — registry-driven tool grid grouped into categories for crawl + UX. */

export default function Home() {
  const [query, setQuery] = useState("");
  useEffect(() => {
    // ?q= support (SearchAction schema): prefill + filter on load
    try {
      const q = new URLSearchParams(window.location.search).get("q") || "";
      if (q) setQuery(q);
    } catch (e) { /* ignore */ }
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    // The front door lists in-scope tools only. Leaving an off-topic calculator
    // reachable from the homepage is the same signal as sitemapping it: a money
    // site whose own front page offers a topsoil calculator. See lib/topical.ts.
    if (!q) return IN_SCOPE_TOOLS;
    return IN_SCOPE_TOOLS.filter((t) =>
      (t.title + " " + t.shortTitle + " " + t.description + " " + t.slug).toLowerCase().includes(q)
    );
  }, [q]);
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESC,
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      // Publisher node added 2026-10-21: the homepage carried WebSite + SearchAction
      // but no Organization, so nothing on the site's most-crawled URL said who
      // publishes it. Shared with lib/pageSchema.ts so there is one definition.
      ORGANIZATION_NODE,
    ],
  };

  // One categorisation rule, shared with the hub pages.
  const grouped = CATEGORIES.map((c) => ({
    ...c,
    tools: filtered.filter((t) => categorize(t.slug).slug === c.slug),
  })).filter((c) => c.tools.length > 0);

  // Finance first. The rest is real and stays, but it is not why anyone should
  // trust this site with a salary figure, so it does not lead.
  const financeGroups = grouped.filter((c) => c.tier === "finance");
  const otherGroups = grouped.filter((c) => c.tier === "other");

  // One renderer for both groups, so the demoted set cannot drift visually or
  // structurally from the ones that lead.
  const renderSection = (c) => (
    <section key={c.slug} id={c.slug} className="cat-section">
      {/* h2 links the category landing page — those pages were orphaned
          (sitemap-only, no internal links) before this */}
      <h2 className="cat-title">
        <Link href={`/calculators/${c.slug}`}>{c.name}</Link>
      </h2>
      <div className="tool-grid">
        {c.tools.map((t) => (
          <Link key={t.slug} href={`/${t.slug}`} className="tool-card">
            <h3>{t.shortTitle}</h3>
            <p>{t.description.split(".")[0]}.</p>
            <span className="cta">Open calculator &rarr;</span>
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <>
      <Head>
        <title>US Money HQ — Pay, Tax, Mortgage &amp; Retirement Calculators (2026)</title>
        <meta name="description" content={HOMEPAGE_DESC} />
        <link rel="canonical" href={SITE_URL} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="US Money HQ — Pay, Tax, Mortgage & Retirement Calculators" />
        <meta property="og:description" content={HOMEPAGE_DESC} />
        <meta property="og:url" content={SITE_URL} />
        <meta property="og:site_name" content={SITE_NAME} />
        <meta property="og:image" content={`${SITE_URL}/og.png`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="US Money HQ — verified 2026 US financial calculators" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      </Head>

      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div>
              <span className="hero-eyebrow">Verified 2026 data · No sign-up</span>
              <h1>Know what your money actually does.</h1>
              <p className="hero-sub">
                Free US calculators for take-home pay, federal and state tax, mortgage
                payments, debt payoff and retirement. Every formula, every source and every
                exclusion is shown beside the number — not hidden behind a login.
              </p>
              <div className="hero-ctas">
                <Link href="#quick-launch" className="btn-primary">
                  Open a calculator &rarr;
                </Link>
                <Link href="/guides" className="btn-ghost">
                  Read the guides
                </Link>
              </div>
              <div className="trust-strip">
                <span><strong>Verified 2026 IRS, Federal Reserve &amp; CFPB data</strong></span>
                <span>Independent US financial tools &amp; guides</span>
                <span>No account · nothing stored</span>
              </div>
            </div>
            <div>
              <img
                className="hero-art"
                src="/art/hero-telemetry.svg"
                width="900"
                height="520"
                alt="US Money HQ telemetry panel showing take-home pay, a 30-year mortgage payment and a 401(k) projection with the IRS, SSA and CFPB sources behind them"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="container">
        <section id="quick-launch" aria-labelledby="quick-launch-heading">
          <div className="section-head">
            <span className="section-eyebrow">Start here</span>
            <h2 id="quick-launch-heading">The five calculators people open first</h2>
            <p>
              Each one runs in your browser, uses the current published rates and brackets,
              and shows the arithmetic behind the answer.
            </p>
          </div>
          <div className="quick-launch">
            {QUICK_LAUNCH.map((c) => (
              <Link key={c.slug} href={`/${c.slug}`} className="quick-card">
                <span className="ql-kicker">{c.kicker}</span>
                <h3>{c.title}</h3>
                <p>{c.blurb}</p>
                <span className="ql-go">Open &rarr;</span>
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="tiles-heading">
          <div className="section-head">
            <span className="section-eyebrow">Browse by subject</span>
            <h2 id="tiles-heading">Four money areas, plus the guides</h2>
          </div>
          <div className="cat-tiles">
            <Link href="/paycheck-calculator" className="cat-tile">
              <img src="/art/cat-taxes-paycheck.svg" width="480" height="240" alt="Paycheck breakdown graphic showing gross pay split into federal tax, FICA and take-home pay" loading="lazy" />
              <div className="cat-tile-body">
                <h3>Taxes &amp; Paycheck</h3>
                <p>Take-home pay, brackets, FICA, state tax and what a raise really adds.</p>
              </div>
            </Link>
            <Link href="/high-yield-savings-calculator" className="cat-tile">
              <img src="/art/cat-banking-savings.svg" width="480" height="240" alt="Chart graphic comparing a high-yield savings balance against a national-average account" loading="lazy" />
              <div className="cat-tile-body">
                <h3>Banking &amp; Savings</h3>
                <p>HYSA and CD returns, emergency funds, and the FDIC coverage limit.</p>
              </div>
            </Link>
            <Link href="/debt-avalanche-vs-snowball" className="cat-tile">
              <img src="/art/cat-credit-debt.svg" width="480" height="240" alt="Chart graphic comparing avalanche and snowball debt payoff curves" loading="lazy" />
              <div className="cat-tile-body">
                <h3>Credit &amp; Debt</h3>
                <p>Payoff order, total interest, and what an extra payment removes.</p>
              </div>
            </Link>
            <Link href="/roth-ira-vs-401k-calculator" className="cat-tile">
              <img src="/art/cat-investing-retirement.svg" width="480" height="240" alt="Chart graphic showing compounding growth with contributions and an employer match" loading="lazy" />
              <div className="cat-tile-body">
                <h3>Investing &amp; Retirement</h3>
                <p>401(k) match, Roth against traditional, RMDs and compounding.</p>
              </div>
            </Link>
            <Link href="/guides" className="cat-tile">
              <img src="/art/cat-guides.svg" width="480" height="240" alt="Guide page illustration with an embedded data chart" loading="lazy" />
              <div className="cat-tile-body">
                <h3>Guides</h3>
                <p>Plain-English explainers, each with the calculator built into the page.</p>
              </div>
            </Link>
          </div>
        </section>

        <section aria-labelledby="featured-heading">
          <div className="section-head">
            <span className="section-eyebrow">Editorial</span>
            <h2 id="featured-heading">Featured guides</h2>
          </div>
          <div className="cat-tiles">
            {FEATURED_GUIDES.map((g) => (
              <Link key={g.href} href={g.href} className="cat-tile">
                <img src={g.art} width="480" height="240" alt={g.alt} loading="lazy" />
                <div className="cat-tile-body">
                  <h3>{g.title}</h3>
                  <p>{g.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <div className="search-bar" style={{ marginTop: 44 }}>
          <input
            type="search"
            placeholder={`Search ${TOOLS.length} calculators — try 'mortgage', 'tax', 'bmi'…`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search calculators"
          />
          {q && <p className="search-count">{filtered.length} of {TOOLS.length} tools match "{query.trim()}"</p>}
        </div>

        <nav className="cat-jump" aria-label="Money calculators">
          {financeGroups.map(renderSection)}
        </nav>

        {otherGroups.length > 0 && (
          <section className="other-tools" aria-labelledby="other-tools-heading">
            <h2 id="other-tools-heading">Other calculators</h2>
            <p className="note">
              Not part of the money focus above. Kept because they are used and they
              work — the same sourcing standard applies, and no claim is made beyond
              what each one computes.
            </p>
            {otherGroups.map(renderSection)}
          </section>
        )}

        <div className="seo">
          <h2>Popular salary scenarios</h2>
          <p>See exactly what different salaries take home in every state:</p>
          <p><a href="/salary-after-tax-calculator/75000">$75,000 salary</a> · <a href="/salary-after-tax-calculator/100000">$100,000 salary</a> · <a href="/salary-after-tax-calculator/150000">$150,000 salary</a> · <a href="/salary-after-tax-calculator/100000/california">$100k in California</a> · <a href="/salary-after-tax-calculator/100000/texas">$100k in Texas</a> · <a href="/salary-after-tax-calculator/100000/new-york">$100k in New York</a></p>
          <h2>For developers &amp; AI agents</h2>
          <p>
            <Link href="/developers">Connect all 105 calculators to AI agents</Link> via MCP, llms.txt,
            and the REST API — free, no key.
          </p>
          <h2>Popular home scenarios</h2>
          <p><a href="/home-affordability-calculator/100000">House on $100k</a> · <a href="/home-affordability-calculator/150000">House on $150k</a> · <a href="/mortgage-calculator/300000">$300k mortgage</a> · <a href="/mortgage-calculator/500000">$500k mortgage</a> · <a href="/mortgage-calculator/houston-texas">Houston mortgage</a> · <a href="/mortgage-calculator/new-york-new-york">NYC mortgage</a></p>
          <h2>Why use our calculators?</h2>
          <p>Every calculator runs instantly in your browser — no page reloads, no sign-up, no data collected. Formulas use standard US amortization, current federal tax brackets, and state-specific tax data. Full transparency: see our <a href="/methodology">methodology page</a> for the exact formulas and data sources.</p>
          <h2>State-specific tools</h2>
          <p>Salary, paycheck, income tax, mortgage, sales tax, property tax, and home affordability calculators are available for all 50 states — for example <a href="/salary-after-tax-calculator/texas">Texas</a>, <a href="/salary-after-tax-calculator/california">California</a>, <a href="/salary-after-tax-calculator/florida">Florida</a>, and <a href="/salary-after-tax-calculator/new-york">New York</a>. See the <a href="/states">full state list</a> for every state&apos;s tax structure, or compare two states side by side.</p>
          <h2>Embed our calculators free</h2>
          <p>Webmasters and bloggers: add accurate financial calculators to any site with one line of code. See the <a href="/widgets">free embeddable widgets</a> page.</p>
        </div>
      </main>
    </>
  );
}
