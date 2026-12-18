import Head from "next/head";
import Link from "next/link";
import { SITE_URL } from "../../lib/tools";
import { collectionSchema } from "../../lib/pageSchema";

/**
 * /guides — guides hub.
 *
 * REWRITTEN 2026-10-04. Two problems with the previous version:
 *
 * 1. It said "Four cornerstone guides with the calculators built in" above a grid
 *    of EIGHTEEN. A hardcoded count that was true once and silently stopped being
 *    true — the same stale-number class as "Ad-free across all 733 pages" on
 *    /premium. The count is now derived from the list itself.
 *
 * 2. It was a flat grid of 18 cards with no orientation, which is the shape
 *    AdSense calls "low value content" — a directory page with nothing on it.
 *    Grouped into six areas, each with a line saying what that area answers, so a
 *    reader can find the two guides relevant to them instead of scanning 18.
 */

// Plain JS file — no type annotations here, this is pages/*.js not a .ts module.
const GUIDES = [
  { href: "/guides/how-much-house-can-i-afford", title: "How Much House Can I Afford in 2026?", desc: "The 28/36 rule, down payments, and real salary-to-price examples.", group: "Borrowing & housing" },
  { href: "/guides/mortgage-calculator-guide", title: "How Mortgage Payments Work", desc: "PITI, 15 vs 30 years, and rates — the four parts of your payment.", group: "Borrowing & housing" },
  { href: "/guides/home-improvement-guide", title: "Home Improvement Budgeting", desc: "Remodel costs by room, the 10% materials rule, DIY vs pro.", group: "Borrowing & housing" },

  { href: "/guides/salary-after-tax-guide", title: "How Much of Your Salary You Actually Keep", desc: "Federal brackets, FICA, and why your state matters most.", group: "Pay & tax" },
  { href: "/guides/irs-2026-brackets", title: "2026 Tax Brackets and the Standard Deduction", desc: "Every 2026 bracket and deduction figure, transcribed from IRS Rev. Proc. 2025-32.", group: "Pay & tax" },
  { href: "/guides/tax-refund-guide", title: "Tax Refunds Decoded", desc: "Why a big refund means you overpaid — and the fix.", group: "Pay & tax" },
  { href: "/guides/take-home-pay-by-metro-2026", title: "Take-Home Pay in 50 Metros (2026)", desc: "Our own dataset: the same $100k nets $8,500 more in one metro than another.", group: "Pay & tax" },

  { href: "/guides/debt-payoff-guide", title: "The Fastest Way to Pay Off Debt", desc: "Snowball vs avalanche, and the power of extra payments.", group: "Debt" },
  { href: "/guides/debt-snowball-guide", title: "Multiple Debts? Run the Snowball", desc: "The debt-free date and the method that keeps you going.", group: "Debt" },
  { href: "/guides/debt-consolidation-2026", title: "Debt Consolidation (2026)", desc: "Snowball vs avalanche vs consolidation — the math.", group: "Debt" },

  { href: "/guides/401k-guide", title: "The 401k Guide", desc: "Match, limits, Roth vs traditional — the free money rule.", group: "Investing & retirement" },
  { href: "/guides/how-to-start-investing-2026", title: "How to Start Investing (2026)", desc: "The 5-step beginner path with compounding math.", group: "Investing & retirement" },
  { href: "/guides/investing-basics-guide", title: "Investing Basics", desc: "Compound growth, index funds, and time in the market.", group: "Investing & retirement" },
  { href: "/guides/rmd-guide", title: "RMDs Explained", desc: "Required distributions, the penalty, and the math.", group: "Investing & retirement" },
  { href: "/guides/529-guide", title: "The 529 Plan Guide", desc: "Tax-free growth, state deductions, and college costs.", group: "Investing & retirement" },

  { href: "/guides/best-cd-rates-2026", title: "Best CD Rates (2026)", desc: "Where to lock a high rate, term by term.", group: "Where to keep cash" },
  { href: "/guides/best-high-yield-savings-2026", title: "Best High-Yield Savings (2026)", desc: "What your emergency fund should earn.", group: "Where to keep cash" },

  { href: "/guides/best-budgeting-apps-2026", title: "Best Budgeting Apps (2026)", desc: "Free vs paid — which budget app actually saves you money.", group: "Everyday money" },
  // Removed 2026-10-15: /guides/health-fitness-guide is out of scope (a health guide
  // on a money site). It stays live and is noindexed, but it is not promoted from the
  // index — a link is a promotion even when the target is noindexed. See lib/topical.ts.
  { href: "/guides/shopify-vs-etsy-vs-wix-2026", title: "Shopify vs Etsy vs Wix (2026)", desc: "Startup costs, fees, and which platform pays off for a side hustle.", group: "Everyday money" },

  // ── 2026 flagship batch (engine-computed, .gov-cited, one SVG chart each) ──
  { href: "/guides/paycheck-deductions-explained-2026", title: "Paycheck Deductions Explained (2026)", desc: "Federal withholding, FICA and pre-tax 401(k) math on $65,000 and $120,000.", group: "Pay & tax" },
  { href: "/guides/state-income-tax-comparison-2026", title: "State Income Tax Comparison (2026)", desc: "$100,000 take-home in the nine no-income-tax states vs California, New York and New Jersey.", group: "Pay & tax" },
  { href: "/guides/high-yield-savings-vs-cd-2026", title: "High-Yield Savings vs CD vs Treasury Bills (2026)", desc: "The real one-year math on $25,000, plus the FDIC limit and 1099-INT tax rules.", group: "Where to keep cash" },
  { href: "/guides/emergency-fund-how-much-2026", title: "How Much Emergency Fund? 3 vs 6 vs 9 Months", desc: "Sized by household and income stability, with a monthly runway worksheet.", group: "Where to keep cash" },
  { href: "/guides/debt-avalanche-vs-snowball-guide", title: "Avalanche vs Snowball: $25,000 Payoff Math", desc: "Total interest, payoff order and what a $150 extra payment saves.", group: "Debt" },
  { href: "/guides/credit-card-apr-minimum-payment-trap", title: "The Credit Card Minimum Payment Trap", desc: "24% APR daily-rate math on $5K, $10K and $20K balances.", group: "Debt" },
  { href: "/guides/50-30-20-budget-rule-real-numbers", title: "50/30/20 Budget Rule With Real Numbers", desc: "$55K, $85K and $140K households, plus the high-cost-of-living adjustment.", group: "Everyday money" },

  // ── 2026 flagship batch 2 ──
  { href: "/guides/how-much-house-can-i-afford-2026", title: "How Much House Can I Afford? (2026)", desc: "The 28/36 rule worked on $90K, $150K and $220K incomes with a PITI breakdown.", group: "Borrowing & housing" },
  { href: "/guides/mortgage-pmi-and-closing-costs-guide", title: "PMI Cancellation and Closing Costs", desc: "80% LTV request, 78% automatic termination, FHA MIP compared, closing costs itemized.", group: "Borrowing & housing" },
  { href: "/guides/roth-ira-vs-traditional-401k-2026", title: "Roth IRA vs Traditional 401(k) (2026)", desc: "2026 limits, match-first ladder, and the marginal-rate crossover math.", group: "Investing & retirement" },
  { href: "/guides/capital-gains-tax-rates-2026", title: "Capital Gains Tax Rates 2026", desc: "0%, 15%, 20% brackets, the 3.8% NIIT, wash sales and tax-loss harvesting.", group: "Pay & tax" },
  { href: "/guides/social-security-claiming-age-62-67-70", title: "Social Security at 62, 67 or 70", desc: "Early reduction, 8% delayed credits and the break-even age math.", group: "Investing & retirement" },
  { href: "/guides/529-college-savings-plan-rules-2026", title: "529 College Savings Plan Rules (2026)", desc: "Tax-free growth, qualified expenses and the $35,000 Roth rollover rules.", group: "Investing & retirement" },
];

/** What each group answers. A directory with no orientation is a list, not a guide. */
const GROUP_NOTES = {
  "Borrowing & housing": "What a lender will actually approve, what the payment is made of, and what it costs to keep the house afterwards.",
  "Pay & tax": "The gap between what you are offered and what arrives, and how state of residence changes it.",
  Debt: "What each payoff method really does to the interest and the timeline, and which one you will stick to.",
  "Investing & retirement": "What compounding does over decades, and the account rules that decide how much of it you keep.",
  "Where to keep cash": "What money you are not investing should earn, and what to check before moving it.",
  "Everyday money": "Budgets, health numbers and side income — the recurring decisions that add up.",
};

const GROUPS = Array.from(new Set(GUIDES.map((g) => g.group)));

/**
 * JSON-LD for the hub — added 2026-10-21.
 *
 * The hub carried NO structured data, which meant the 18 guides were individually
 * machine-readable (Article) while the collection that contains them was not: an
 * answer engine could cite one guide but had no statement of what the guide set
 * is. The ItemList is built from the SAME array the page renders, so the markup
 * cannot list a guide the page does not show (and cannot drift as the list grows).
 */
const SCHEMA = collectionSchema({
  name: "Money Guides — Plain English, With the Calculator Built In",
  description:
    "Plain-English US money guides, each with the calculator built into the page: borrowing, pay and tax, debt payoff, investing, and where to keep cash.",
  path: "/guides",
  items: GUIDES,
});

export default function GuidesHub() {
  return (
    <>
      <Head>
        <title>Money Guides — Plain English, With the Calculator Built In | US Money HQ</title>
        <meta
          name="description"
          content={`${GUIDES.length} plain-English money guides, each with the calculator built into the page: borrowing, pay and tax, debt payoff, investing, and where to keep cash.`}
        />
        <link rel="canonical" href={`${SITE_URL}/guides`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEMA) }} />
      </Head>
      <section className="guide-hero">
        <div className="container">
          <div className="guide-hero-inner">
            <div>
              <span className="hero-eyebrow">Plain English · Calculator built in</span>
              <h1>Money Guides, No Jargon</h1>
              <p className="lede">
                {GUIDES.length} guides, each with the calculator built into the page — so you can
                read why the answer is what it is, then run your own numbers without leaving.
              </p>
              <div className="guide-meta">
                <span>Fact-checked for 2026 data</span>
                <span>·</span>
                <span>Sourced from IRS, SSA, CFPB and Federal Reserve publications</span>
              </div>
            </div>
            <img
              src="/art/cat-guides.svg"
              width="480"
              height="240"
              alt="Guide page illustration with an embedded data chart"
            />
          </div>
        </div>
      </section>

      <main className="container">
        <nav className="breadcrumbs">
          <Link href="/">Home</Link> <span aria-hidden="true">›</span> <span>Guides</span>
        </nav>

        <div className="cat-tiles" style={{ marginTop: 8 }}>
          <Link href="/guides/irs-2026-brackets" className="cat-tile">
            <img src="/art/cat-taxes-paycheck.svg" width="480" height="240" alt="Paycheck breakdown graphic showing gross pay split into federal tax, FICA and take-home pay" />
            <div className="cat-tile-body">
              <h3>2026 Tax Brackets, Read From the Source</h3>
              <p>Every bracket threshold and standard deduction from IRS Rev. Proc. 2025-32.</p>
            </div>
          </Link>
          <Link href="/guides/best-high-yield-savings-2026" className="cat-tile">
            <img src="/art/cat-banking-savings.svg" width="480" height="240" alt="Chart graphic comparing a high-yield savings balance against a national-average account" />
            <div className="cat-tile-body">
              <h3>High-Yield Savings in 2026</h3>
              <p>What your emergency fund should earn, and the FDIC limit that caps it.</p>
            </div>
          </Link>
          <Link href="/guides/debt-payoff-guide" className="cat-tile">
            <img src="/art/cat-credit-debt.svg" width="480" height="240" alt="Chart graphic comparing avalanche and snowball debt payoff curves" />
            <div className="cat-tile-body">
              <h3>The Fastest Way to Pay Off Debt</h3>
              <p>Avalanche against snowball, and what an extra payment actually removes.</p>
            </div>
          </Link>
          <Link href="/guides/401k-guide" className="cat-tile">
            <img src="/art/cat-investing-retirement.svg" width="480" height="240" alt="Chart graphic showing compounding growth with an employer match" />
            <div className="cat-tile-body">
              <h3>The 401(k) Guide</h3>
              <p>Employer match, 2026 limits, and traditional against Roth in after-tax dollars.</p>
            </div>
          </Link>
        </div>

        <div className="seo" style={{ maxWidth: 760, margin: "0 auto" }}>
          <h2>How to use these</h2>
          <p>
            Every guide here works the same way: it explains the mechanism first, shows a worked
            example with the arithmetic visible, and then hands you the calculator already loaded
            with that example. You can change one input and see exactly which way the answer
            moves, which is the part a paragraph alone cannot show you.
          </p>
          <p>
            Start with the one question you actually have today. These are written to be read in
            ten minutes, not to be worked through in order.
          </p>
        </div>

        {GROUPS.map((group) => (
          <section key={group} style={{ marginTop: 40 }}>
            <h2>{group}</h2>
            <p className="sub" style={{ maxWidth: 760 }}>{GROUP_NOTES[group]}</p>
            <div className="tool-grid">
              {GUIDES.filter((g) => g.group === group).map((g) => (
                <Link key={g.href} href={g.href} className="tool-card">
                  <h3>{g.title}</h3>
                  <p>{g.desc}</p>
                  <span className="cta">Read the guide →</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </>
  );
}
