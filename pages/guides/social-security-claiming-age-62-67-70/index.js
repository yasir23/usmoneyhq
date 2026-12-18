import GuideDoc from "../../../components/GuideDoc";
import { socialSecurityEstimate, SS_BEND_POINTS } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

const SALARY = 90000;
const b62 = socialSecurityEstimate(40, 62, SALARY);
const b67 = socialSecurityEstimate(40, 67, SALARY);
const b70 = socialSecurityEstimate(40, 70, SALARY);

/** The engine returns null for the break-even when the comparison bases are
 *  equal (full retirement age). Render that as "n/a" — never the string "null". */
const be = (v) => (v === null || v === undefined || Number.isNaN(Number(v)) ? "n/a" : String(v));

const AGES = Array.from({ length: 29 }, (_, i) => 62 + i);
const cum = (monthly, claimAge) => AGES.map((a) => Math.max(0, a - claimAge) * monthly * 12);

const doc = {
  slug: "social-security-claiming-age-62-67-70",
  title: "Social Security Claiming Age: 62 vs 67 vs 70 Break-Even Math (2026)",
  h1: "Social Security at 62, 67 or 70: the break-even math",
  description:
    "Early claiming reduction, delayed retirement credits of 8% a year past full retirement age, and the cumulative break-even age for a $90,000 salary — computed with the 2026 SSA bend points.",
  eyebrow: "Investing & retirement · claiming age",
  lede:
    "Claim at 62 and the benefit is reduced; wait past 67 and it grows by 8% a year until 70. The question is not which number is bigger — it is at what age the smaller check taken earlier has been caught by the larger check taken later, and whether you expect to be alive past that age.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-investing-retirement.svg",
    alt: "Chart graphic showing compounding growth with contributions and an employer match",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On a $90,000 salary, full retirement age 67 pays about ${usd(b67.monthly)} a month; claiming at 62 pays about ${usd(b62.monthly)} and at 70 about ${usd(b70.monthly)}.`,
    `Claiming at 62 reduces the benefit by roughly ${((1 - b62.factor) * 100).toFixed(0)}% against full retirement age; waiting to 70 increases it by ${((b70.factor - 1) * 100).toFixed(0)}%.`,
    `The break-even age between 62 and 67 is about ${be(b62.breakEvenAge)}; between 67 and 70 it is about ${be(b70.breakEvenAge)}.`,
    "The 8% a year delayed credit is simple, not compounded: from 67 to 70 it adds 24% to the benefit.",
    "Break-even is arithmetic on the check alone — it ignores longevity, taxes, spousal benefits and whether you need the income to live on.",
  ],
  chart: {
    kind: "line",
    title: "Cumulative Social Security received, by claiming age (age 62 to 90)",
    alt: "Line chart of cumulative Social Security benefits by age for claiming at 62, 67 and 70",
    series: [
      { name: "Claim at 62", color: "#94A3B8", points: cum(b62.monthly, 62), display: usd(b62.monthly) + "/mo" },
      { name: "Claim at 67", color: "#64748B", points: cum(b67.monthly, 67), display: usd(b67.monthly) + "/mo" },
      { name: "Claim at 70", color: "#10B981", points: cum(b70.monthly, 70), display: usd(b70.monthly) + "/mo" },
    ],
    caption:
      "Cumulative dollars received from age 62 through age 90, on a $90,000 salary with full retirement age 67 and the 2026 SSA bend points. The lines cross where the later claim catches the earlier one.",
  },
  sections: [
    {
      h2: "Three levers: full retirement age, early reduction, delayed credits",
      paras: [
        "Full retirement age (FRA) is 67 for anyone born in 1960 or later. Claiming before it reduces the benefit permanently: 5/9 of 1% a month for the first 36 months and 5/12 of 1% for each month beyond that — roughly 30% at 62. Claiming after it adds delayed retirement credits of 8% a year up to age 70, and there is no further credit after 70.",
        "The reduction and the credits are permanent. A benefit claimed at 62 stays reduced for life, apart from annual cost-of-living adjustments; the credit earned by waiting is not added later. That is why the claiming decision is usually the single largest lever a retiree controls over their lifetime income.",
      ],
    },
    {
      h2: "How the benefit is computed",
      paras: [
        "The starting point is average indexed monthly earnings — your highest 35 years of covered earnings, adjusted for wage growth. That figure is passed through a progressive formula: 90% of the first bend point, 32% of the next, 15% above the second. The 2026 bend points are " + usd(SS_BEND_POINTS.first) + " and " + usd(SS_BEND_POINTS.second) + " of monthly earnings.",
        "The output is the primary insurance amount — the benefit at full retirement age. Every claiming age is then a multiple of it: " + b62.factor + " at 62, 1.000 at 67, " + b70.factor + " at 70 for the salary modelled here. The formula is why additional years of work at a high salary move the number slowly: only the top 35 years count, and the 15% band carries the least weight per dollar.",
      ],
    },
    {
      h2: "Worked: $90,000 salary, three claiming ages",
      table: {
        head: ["Claim age", "Adjustment vs FRA", "Monthly benefit", "Annual benefit", "Break-even age vs FRA"],
        rows: [
          ["62", ((b62.factor - 1) * 100).toFixed(1) + "%", usd(b62.monthly), usd(b62.annual), be(b62.breakEvenAge)],
          ["67 (FRA)", "0%", usd(b67.monthly), usd(b67.annual), "n/a"],
          ["70", "+" + ((b70.factor - 1) * 100).toFixed(1) + "%", usd(b70.monthly), usd(b70.annual), be(b70.breakEvenAge)],
        ],
        note:
          "Primary insurance amount " + usd(b67.pia) + " a month at full retirement age, projected from a $90,000 salary with the 2026 SSA bend points. Actual benefits depend on the full 35-year earnings record, not a constant salary.",
      },
      paras: [
        `The gap between 62 and 70 is ${usd(b70.monthly - b62.monthly)} a month, or ${usd(b70.annual - b62.annual)} a year. That is not a rounding difference over a twenty-year retirement.`,
        "It is also not free: the 62 claimant receives years of checks the 70 claimant never sees. The break-even age is where the cumulative totals cross — " + be(b62.breakEvenAge) + " between 62 and 67, and " + be(b70.breakEvenAge) + " between 67 and 70.",
      ],
    },
    {
      h2: "Break-even is the whole argument, and it has assumptions",
      paras: [
        "The break-even calculation divides the money you forgo by claiming early by the extra monthly amount you get by waiting. If you claim at 62 and live to 95, the 67 claim wins in cumulative dollars; if you die at 70, claiming at 62 won. Neither outcome is knowable in advance, which is why the decision is usually framed as insurance: delaying is buying more lifetime income, and a longer life makes that insurance worth more.",
        "The calculation also ignores several real effects. A married couple's survivor benefit is based on the higher of the two benefits, so delaying the higher earner extends the protected income to whichever spouse lives longer. Benefits may be taxable depending on other income. And a retiree who would otherwise draw from a portfolio while delaying may be converting a market-exposed asset into an inflation-adjusted annuity at an attractive rate.",
      ],
    },
    {
      h2: "How to check your own record before deciding",
      bullets: [
        "Create or sign in to your my Social Security account at ssa.gov to see your earnings record and benefit estimates at each age.",
        "Check the earnings record for missing years — an omitted year reduces your 35-year average.",
        "Run the break-even at your own estimate rather than the average, because the dollar amounts change the answer less than the ages do.",
        "Check whether a spousal or survivor benefit is higher than your own; claiming strategy can differ.",
        "Model the tax: up to 85% of benefits can be taxable above certain income thresholds, and the threshold has not been indexed.",
      ],
    },
    {
      h2: "Spousal and survivor benefits change the answer",
      paras: [
        "A married couple does not make two independent claiming decisions. A spouse can claim a spousal benefit of up to half the worker's full retirement age benefit, and a surviving spouse receives a survivor benefit based on what the deceased was receiving or entitled to receive — which is why the higher earner's claiming age matters for two lifetimes, not one.",
        `That is the strongest argument for the higher earner delaying. A survivor benefit inherits the larger check, so a household where the higher earner claims at 70 has protected income equal to ${usd(b70.monthly)} a month for whichever spouse lives longer, while a household that claims both at 62 locks in the smaller amount for the survivor as well.`,
        "There is a sequencing point too: a lower-earning spouse may claim early while the higher earner delays, because the survivor benefit is based on the higher earner's record and the lower earner's early claim does not reduce it. Spousal benefits themselves do not earn delayed retirement credits, so waiting past full retirement age to claim a spousal benefit gains nothing.",
      ],
    },
    {
      h2: "Working while claiming before full retirement age",
      paras: [
        "Claiming before full retirement age while still earning wages triggers the retirement earnings test. Benefits are withheld above an annual exempt amount — a dollar for every two dollars above it in the years before the year you reach full retirement age, and a third of a dollar above it in the year you reach it. The withheld amount is not lost: when you reach full retirement age, the Social Security Administration recalculates your benefit to account for the months it withheld.",
        "For someone who plans to keep working full time, that arithmetic usually points to waiting: a reduced benefit plus withheld checks is worse than a larger benefit later, and the recalculation at full retirement age only partially restores the early claim. If the plan is to stop work at 62 and live on the benefit, the earnings test does not apply at all.",
        "The practical check is short. Look at expected earned income for the year, compare it with the exempt amount for that year on ssa.gov, and if the excess is large, run the break-even at the later claiming age before filing. The calculator on this site shows the monthly amounts at each age from a given salary, which is the input the decision actually depends on.",
      ],
    },
  ],
  faq: [
    {
      q: "Should I claim Social Security at 62, 67 or 70?",
      a: `It depends on your expected longevity, your need for the income and your spouse's benefit. On the $90,000 example here, 62 pays ${usd(b62.monthly)} a month, 67 pays ${usd(b67.monthly)} and 70 pays ${usd(b70.monthly)}. The break-even age is about ${be(b62.breakEvenAge)} for 62 against 67, and about ${be(b70.breakEvenAge)} for 70 against 67.`,
    },
    {
      q: "How much does claiming at 62 reduce my benefit?",
      a: "For someone with a full retirement age of 67, claiming at 62 reduces the benefit by 30% — 5/9 of 1% a month for the first 36 months early and 5/12 of 1% for each month after that. The reduction is permanent and applies for the rest of your life.",
    },
    {
      q: "Do delayed retirement credits keep growing after 70?",
      a: "No. Delayed retirement credits accrue at 8% a year from full retirement age to age 70 and stop there. There is no advantage to waiting past 70 to claim, and no further credit is added.",
    },
  ],
  sources: [
    {
      label: "SSA — Benefits planner: retirement",
      href: "https://www.ssa.gov/benefits/retirement/planner/",
      note: "full retirement age, early reduction and delayed credits",
      gov: true,
    },
    {
      label: "SSA — Early or delayed retirement",
      href: "https://www.ssa.gov/benefits/retirement/planner/agereduction.html",
      note: "the exact month-by-month reduction and credit formulas",
      gov: true,
    },
    {
      label: "SSA — Contribution and benefit base",
      href: "https://www.ssa.gov/oact/cola/cbb.html",
      note: "the wage base that caps taxable earnings each year",
      gov: true,
    },
    {
      label: "SSA — my Social Security account",
      href: "https://www.ssa.gov/myaccount/",
      note: "your own earnings record and benefit estimates",
      gov: true,
    },
  ],
  related: [
    {
      href: "/social-security-calculator",
      label: "Social Security Calculator",
      why: "Estimate the benefit at each claiming age from your salary.",
    },
    {
      href: "/retirement-calculator",
      label: "Retirement Calculator",
      why: "See how Social Security fits with your savings and withdrawal rate.",
    },
  ],
};

export default function SocialSecurityClaimingGuide() {
  return <GuideDoc doc={doc} />;
}
