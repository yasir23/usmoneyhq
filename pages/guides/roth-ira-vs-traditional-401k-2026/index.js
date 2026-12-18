import GuideDoc from "../../../components/GuideDoc";
import { rothVs401k } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const usdShort = (n) => (n >= 1000000 ? "$" + (n / 1000000).toFixed(2) + "M" : usd(n));

const AGE = 30;
const RETIRE = 65;
const CONTRIB = 12000;
const MATCH = 50; // 50% of the employee contribution
const CUR_RATE = 24;
const RET_RATE = 22;
const RETURN = 7;

const r = rothVs401k(AGE, RETIRE, CONTRIB, MATCH, CUR_RATE, RET_RATE, RETURN);

const doc = {
  slug: "roth-ira-vs-traditional-401k-2026",
  title: "Roth IRA vs Traditional 401(k) in 2026: The After-Tax Math",
  h1: "Roth IRA vs traditional 401(k) in 2026: the after-tax math",
  description:
    "2026 IRS limits ($24,500 401(k), $7,500 IRA), the employer-match ladder, and the marginal-rate crossover that decides whether Roth or traditional wins — worked at a 24% current rate and 22% retirement rate.",
  eyebrow: "Investing & retirement · 2026",
  lede:
    "The two accounts are not different investments; they are different tax timing. Traditional contributions avoid tax now and are taxed on withdrawal. Roth contributions are taxed now and come out tax-free. Which wins is a question about the rate you pay today against the rate you will pay later — and the employer match sits above both.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-investing-retirement.svg",
    alt: "Chart graphic showing compounding growth with contributions and an employer match",
    width: 480,
    height: 240,
  },
  takeaways: [
    `The 2026 401(k) elective deferral limit is $24,500 ($32,500 at age 50 and over); the IRA limit is $7,500.`,
    `At a 24% current marginal rate and a 22% retirement rate, $12,000 a year for ${r.years} years grows to ${usdShort(r.tradAfterTax)} after tax in a traditional 401(k) with a 50% match, against ${usdShort(r.rothAfterTax)} from the same contribution in a Roth with no match.`,
    `The match is the difference: ${usd(r.employerMatchTotal)} of employer money over ${r.years} years, which is why the order is always match first, then the tax-timing choice.`,
    `The upfront tax break on the traditional contribution is ${usd(r.upfrontTaxBreakYear)} a year at a 24% rate — ${usd(r.upfrontTaxBreakTotal)} over the projection.`,
    "If your retirement marginal rate will be higher than today's, Roth wins; lower, traditional wins; equal, they tie on identical inputs and the tiebreakers are RMDs and flexibility.",
  ],
  chart: {
    kind: "line",
    title: "After-tax balance by year: Roth IRA vs traditional 401(k)",
    alt: "Line chart of after-tax retirement balance by year comparing a Roth IRA contribution against a traditional 401(k) with an employer match",
    series: [
      { name: "Traditional 401(k), after tax", color: "#10B981", points: r.tradAfterTaxSeries, display: usdShort(r.tradAfterTax) },
      { name: "Roth IRA, after tax", color: "#94A3B8", points: r.rothSeries, display: usdShort(r.rothAfterTax) },
    ],
    caption:
      "$12,000 a year from age 30 to 65 at a 7% annual return, 50% employer match on the 401(k), traditional withdrawals taxed at 22% and the Roth shown after tax. A projection is a test of assumptions, not a forecast.",
  },
  sections: [
    {
      h2: "Two accounts, one variable that decides it",
      paras: [
        "A traditional 401(k) contribution comes out of pre-tax pay: it reduces the income you are taxed on this year, and every dollar withdrawn in retirement is ordinary income. A Roth IRA contribution has no deduction today, and qualified withdrawals are tax-free. Same dollars in, different timing of the tax.",
        "That makes the decision a comparison of marginal rates. If the last dollar you earn today is taxed at 24% and the same dollar, grown, will be taxed at 22% when withdrawn, deferring the tax wins by two points compounded over decades. If your retirement rate will be higher, paying today wins.",
      ],
    },
    {
      h2: "The 2026 limits",
      table: {
        head: ["Account", "2026 limit", "Catch-up", "Tax on withdrawal"],
        rows: [
          ["Traditional / Roth 401(k)", "$24,500", "Additional catch-up at 50+ ($32,500 total)", "Traditional: taxable; Roth: tax-free"],
          ["Traditional / Roth IRA", "$7,500", "Additional catch-up at 50+", "Traditional: taxable; Roth: tax-free"],
        ],
        note:
          "Limits are per person per year across the accounts of a type. Employer contributions do not count against the elective deferral limit. Confirm with the IRS release for your tax year.",
      },
      paras: [
        "The 401(k) limit is far above what most people contribute, which is why the employer plan is the flexible vehicle: it can hold either the traditional or the Roth version within the same dollar ceiling, and the match always goes into the traditional side.",
        "The IRA limit is lower, which is what makes it a natural complement rather than a replacement — someone who maxes the 401(k) can still add the IRA, and the Roth IRA is where the post-tax money typically goes.",
      ],
    },
    {
      h2: "The match comes first, before any tax-timing decision",
      paras: [
        `An employer match is a return on contribution with no market risk: a 50% match on your contribution is an immediate 50% gain on the money you put in, up to the plan's cap. In the projection above the match adds ${usd(r.employerMatchTotal)} of employer money over ${r.years} years.`,
        "No Roth-versus-traditional argument outranks that. Contribute at least enough to capture the full match first, then choose the tax treatment of the next dollar, then the IRA. A plan contributing 4% while the match exists at 6% is leaving part of the compensation on the table.",
      ],
    },
    {
      h2: "The marginal-rate crossover",
      paras: [
        "The crossover is where the current marginal rate equals the expected retirement rate. Below it, traditional wins; above it, Roth wins. The reasoning is arithmetic: traditional multiplies by (1 - future rate), Roth by (1 - current rate), and the account that pays the smaller rate wins.",
        "Two adjustments change where the crossover actually sits. First, a retirement income that is lower than today's salary usually means a lower rate — but not always, because a large traditional balance creates required minimum distributions that can push a retiree into a higher bracket than they expect. Second, the standard deduction fills up first, so a retiree with modest withdrawals can have income in a 0% or 12% band that today's worker would never see.",
      ],
    },
    {
      h2: "Rules that move the answer",
      bullets: [
        "Roth accounts have no required minimum distributions during the owner's lifetime; traditional accounts do, which forces taxable withdrawals whether or not you need the income.",
        "Roth contributions (basis) can be withdrawn before retirement without tax or penalty; traditional withdrawals before 59½ are generally taxed and penalized.",
        "If your income is too high for direct Roth IRA contributions, the backdoor route exists — a non-deductible traditional IRA contribution converted to Roth — and has its own pro-rata rule.",
        "A Roth 401(k) has no income limit and no pro-rata rule, which makes the employer plan the simpler route for people above the IRA phase-out.",
        "Roll a Roth 401(k) into a Roth IRA rather than into a traditional account, and a traditional 401(k) into an IRA by direct rollover to avoid a taxable event.",
      ],
    },
    {
      h2: "What the projection is and is not",
      paras: [
        `The projection assumes a constant ${RETURN}% return, a constant contribution and a constant marginal rate. Real returns vary year to year, contribution limits change, and tax law changes more often than either. What the arithmetic does show is the size of the effect: ${usd(r.upfrontTaxBreakYear)} a year of tax deferral and ${usd(r.difference)} between the two after-tax balances on the assumptions above.`,
        "Use it to see which direction your decision points, then revisit when your marginal rate changes — a raise, a marriage, a move to a state with income tax, or a year of self-employment all move the comparison.",
      ],
    },
    {
      h2: "The five-year rules that catch people out",
      paras: [
        "Roth IRAs have two separate five-year clocks and they are not the same clock. The first governs qualified withdrawals of earnings: it starts on the first day of the tax year in which you made your first contribution to any Roth IRA, and once five tax years have passed, earnings come out tax-free if you are 59½ or older. The second governs conversions: each conversion has its own five-year period before the converted amount can be withdrawn without the 10% penalty.",
        "The practical consequence is that opening a Roth with a small contribution early — even $100 — starts the first clock. A conversion made at age 60 still needs its own five years before the converted principal is penalty-free, though the original contribution basis is available at any time.",
        "Roth 401(k) accounts are different again: the five-year clock for a Roth 401(k) is tracked separately from a Roth IRA's, and a rollover from a Roth 401(k) to a Roth IRA moves the funds into the IRA's clock. This is a detail worth confirming with the plan administrator and the receiving custodian, because a mis-sequenced rollover can reset a clock a saver thought was already running.",
      ],
    },
  ],
  faq: [
    {
      q: "What are the 2026 401(k) and IRA limits?",
      a: "The 2026 401(k) elective deferral limit is $24,500, or $32,500 if you are 50 or older with the catch-up. The IRA limit is $7,500. Employer contributions are separate from the elective deferral limit.",
    },
    {
      q: "Is Roth or traditional better?",
      a: "It depends on whether your marginal tax rate now is higher or lower than the rate you expect in retirement. If your rate will be lower then, traditional wins because the tax is deferred to a cheaper year; if your rate will be higher, Roth wins because you paid at today's lower rate. At equal rates they tie on identical inputs, and the tiebreakers are required minimum distributions and early-access flexibility.",
    },
    {
      q: "Should I capture the match before funding a Roth IRA?",
      a: "Yes. An employer match is an immediate return on the money contributed and is capped by the percentage you elect. Capture the full match first, then decide the tax treatment of additional contributions, then use the IRA.",
    },
  ],
  sources: [
    {
      label: "IRS — 401(k) limit increases to $24,500 for 2026; IRA limit increases to $7,500",
      href: "https://www.irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500",
      note: "the 2026 elective deferral and IRA limits",
      gov: true,
    },
    {
      label: "IRS — Retirement topics: Roth IRA contribution limits",
      href: "https://www.irs.gov/retirement-plans/plan-participant-employee/retirement-topics-ira-contribution-limits",
      note: "IRA contribution rules and phase-outs",
      gov: true,
    },
    {
      label: "IRS — Roth comparison chart",
      href: "https://www.irs.gov/retirement-plans/roth-comparison-chart",
      note: "traditional vs Roth: contributions, withdrawals and RMDs",
      gov: true,
    },
    {
      label: "IRS — Retirement topics: required minimum distributions",
      href: "https://www.irs.gov/retirement-plans/retirement-plan-and-ira-required-minimum-distributions-faqs",
      note: "why traditional balances force taxable withdrawals",
      gov: true,
    },
  ],
  related: [
    {
      href: "/roth-ira-vs-401k-calculator",
      label: "Roth IRA vs 401(k) Calculator",
      why: "Enter your age, contribution and tax rates to compare the after-tax balances.",
    },
    {
      href: "/401k-calculator",
      label: "401(k) Calculator",
      why: "Project a balance with the employer match and see the match's share of the total.",
    },
  ],
};

export default function RothVs401kGuide() {
  return <GuideDoc doc={doc} />;
}
