import Head from "next/head";
import { staticPageSchema } from "../lib/pageSchema";

/**
 * /about — the publisher identity page.
 *
 * JSON-LD added 2026-10-21: the page carried none, so an answer engine reading
 * the site could not tell that this page defines who publishes it. The block is
 * derived from this page's own title and description below.
 */
const SCHEMA = staticPageSchema({
  name: "About US Money HQ",
  description:
    "About US Money HQ — free, fast, accurate US financial and everyday calculators with no sign-up and no data collection.",
  path: "/about",
  type: "AboutPage",
  dateModified: "2026-11-11",
});

export default function About() {
  return (
    <>
      <Head>
        <title>About Us | US Money HQ</title>
        <meta name="description" content="About US Money HQ — free, fast, accurate US financial and everyday calculators with no sign-up and no data collection." />
        <link rel="canonical" href="https://usmoneyhq.com/about" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />
      </Head>
      <main className="container">
        <nav className="breadcrumbs"><span>Home</span> <span aria-hidden="true">›</span> <span>About</span></nav>
        <h1>About US Money HQ</h1>

        <div className="seo">
          <h2>What We Do</h2>
          <p>US Money HQ provides free, fast, accurate online calculators and money tools for mortgages, auto loans, salaries, taxes, debt payoff, health, home improvement, and more. Every tool runs instantly in your browser — no sign-up, no account, no personal data stored.</p>

          <h2>Why We Built This</h2>
          <p>Financial decisions deserve clear numbers. Most calculators hide behind sign-ups, clutter, or outdated formulas. We built a clean, fast alternative covering the questions Americans actually search for — from "how much house can I afford" to "how much water should I drink."</p>

          <h2>Our Standards</h2>
          <p>Formulas use standard, publicly documented methods: standard amortization for loans, current federal tax brackets, Mifflin-St Jeor for TDEE, the US Navy body fat formula, and Naegele&apos;s rule for due dates. Every calculator is labeled with what it includes and what it doesn&apos;t. See the full <a href="/methodology">methodology and data sources</a> page.</p>

          <h2>Editorial Standards</h2>
          <p>Regulated figures — tax brackets, FICA rates, contribution limits, the Social Security wage base, Medicare costs, loan limits — are taken from the agency that publishes them, listed by name on our <a href="/methodology">methodology page</a>. We do not estimate a regulated number, and we do not present an average as a statutory rate: where a figure is an average (state property tax, combined sales tax, typical material costs), the page says so and the result is labeled an estimate.</p>
          <p>Calculators are reviewed against their sources when those sources change — annually each January for IRS inflation adjustments, and quarterly for state tax data. Every tool is also checked automatically each day for results that contradict the page they appear on, and for pages that have drifted below the depth we hold ourselves to.</p>

          <h2>Who Publishes This Site</h2>
          <p>US Money HQ is an independent site, built and maintained by <strong>Yasir Ali Mushtaq</strong>, who writes the calculators, the sourcing rules above, and the corrections log on this page. The site is self-funded and has no investor, no advertiser and no sponsor with a say in what a calculator outputs.</p>
          <p><strong>What we are not:</strong> nobody on this site is a licensed financial advisor, CPA, enrolled agent, or attorney, and nothing here is personalized financial, tax or legal advice. We do not know your circumstances, we cannot review them, and we do not recommend specific products, lenders or advisors. The tools compute standard published formulas on inputs you supply; the judgment about what to do with the result is yours, and for anything with tax or legal consequences it belongs with a licensed professional in your state.</p>
          <p><strong>How to check our work:</strong> every regulated figure on the site is listed with the agency that publishes it on the <a href="/methodology">methodology page</a>. If a number here disagrees with the source, the source is right — tell us via the <a href="/contact">contact page</a> and we correct it and date the correction above.</p>

          <h2>Corrections</h2>
          <p>When we find a material error we fix it and record it here rather than quietly editing the page.</p>
          <ul>
            <li><strong>September 2026</strong> — State salary calculators were using a single flat national estimate for state income tax. Replaced with each state&apos;s own marginal range — flat-rate states at their exact published rate, progressive states interpolated between their own lowest and highest marginal rates. That is materially more specific than the flat estimate it replaced, but it still excludes state bracket thresholds, deductions, credits and local and city taxes, so a state figure can differ from what you owe.</li>
            <li><strong>September 2026</strong> — Automatically generated city and metro permutations of calculator pages were removed from the search index. They differed from their parent page by a few words and added no information.</li>
            <li><strong>September 2026</strong> — Removed a site-wide indexing directive that conflicted with the per-page rules, which had caused some pages to carry contradictory instructions to search engines.</li>
          </ul>

          <p className="muted"><strong>Last reviewed:</strong> 26 September 2026.</p>

          <h2>Monetization</h2>
          <p>The site is free and supported by advertising. Advertisers do not influence calculator results or page content, and no calculator output is changed for commercial reasons. We do not sell data, and we do not require accounts.</p>

          <h2>Contact</h2>
          <p>Questions or corrections? See the <a href="/contact">contact page</a>. We aim to fix formula and data errors within 48 hours of being told about them.</p>
        </div>
      
        <p className="note trust-contact">
          Questions about this page, or a privacy / data request? Email{" "}
          <a href="mailto:hello@usmoneyhq.com">hello@usmoneyhq.com</a> — one address, a real
          inbox, and a reply within 2 business days. Full details on the{" "}
          <a href="/contact">contact page</a>.
        </p>
      </main>
    </>
  );
}
