import GuideDoc from "../../../components/GuideDoc";
import { federalTax, fica, budgetSplit } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

function household(gross) {
  const fed = federalTax(gross, "single").tax;
  const fi = fica(gross, "single").total;
  const annualNet = gross - fed - fi;
  const monthlyNet = annualNet / 12;
  const split = budgetSplit(monthlyNet);
  return { gross, fed, fica: fi, annualNet, monthlyNet, ...split };
}

const h55 = household(55000);
const h85 = household(85000);
const h140 = household(140000);

/** A high-cost metro where rent and utilities alone are 40% of take-home. */
const HCOL_RENT_PCT = 40;
const hcol = {
  needs: h85.monthlyNet * (HCOL_RENT_PCT / 100) + h85.monthlyNet * 0.12,
  wants: h85.monthlyNet * 0.18,
  savings: h85.monthlyNet * 0.2,
};

const doc = {
  slug: "50-30-20-budget-rule-real-numbers",
  title: "50/30/20 Budget Rule With Real Numbers: $55K, $85K and $140K Households",
  h1: "The 50/30/20 budget rule with real numbers: $55K, $85K and $140K",
  description:
    "A 50/30/20 budget worked on actual take-home pay for $55,000, $85,000 and $140,000 US households, with the high-cost-of-living adjustment for when housing alone breaks the 50% needs bucket.",
  eyebrow: "Everyday money · budgeting",
  lede:
    "The 50/30/20 rule is a division of take-home pay: half to needs, 30% to wants, 20% to savings and debt repayment. The rule is simple; the part that decides whether it works is what your take-home actually is, and whether housing leaves the needs bucket with room for anything else.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-guides.svg",
    alt: "Guide page illustration with an embedded data chart",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On an $85,000 salary the take-home pay is about ${usd(h85.monthlyNet)} a month, which splits into ${usd(h85.needs)} needs, ${usd(h85.wants)} wants and ${usd(h85.savings)} savings.`,
    `At $55,000 the 20% savings line is ${usd(h55.savings)} a month; at $140,000 it is ${usd(h140.savings)} — the rule scales with take-home, not with gross.`,
    "The percentages apply to net pay after federal tax and FICA — using gross pay inflates every bucket by 20-25%.",
    `In a high-cost metro where rent and utilities are ${HCOL_RENT_PCT}% of take-home, the needs bucket is already at ${usd(hcol.needs)}, so the realistic version becomes roughly 52/18/20 or 50/20/30 with savings as the priority.`,
    "20% is a floor for savings, not a ceiling: retirement contributions from payroll belong in that 20% even though they never show up in your bank account.",
  ],
  chart: {
    kind: "bar",
    title: "50/30/20 on an $85,000 salary (monthly take-home "
      + usd(h85.monthlyNet) + ")",
    alt: "Bar chart showing a monthly 50/30/20 budget for an 85,000 dollar salary: needs, wants and savings",
    bars: [
      { label: "Needs (50%)", value: h85.needs, color: "#0F766E" },
      { label: "Wants (30%)", value: h85.wants, color: "#64748B" },
      { label: "Savings (20%)", value: h85.savings, color: "#10B981" },
    ],
    caption:
      "Single filer, standard deduction, no state income tax, no pre-tax elections. Take-home is computed by the same engine as the paycheck calculator.",
  },
  sections: [
    {
      h2: "What the rule is, and what it is not",
      paras: [
        "50/30/20 allocates after-tax income: needs at half, wants at 30%, savings and extra debt repayment at 20%. Needs are the bills that keep the household running — housing, utilities, food, transport, insurance, minimum debt payments, childcare. Wants are everything you could cancel next month without losing housing or health coverage. Savings is what is left after the other two, and it includes retirement contributions and extra debt payments.",
        "It is a starting allocation, not a law. Its value is that it forces the three-way split to be explicit, which is more than most budgets do. Its weakness is that the 50% needs bucket was calibrated for a housing cost that no longer exists in many metros.",
      ],
    },
    {
      h2: "Start from take-home pay, not salary",
      paras: [
        `Take an $85,000 salary, single filer, standard deduction, no state income tax. Federal income tax takes ${usd(h85.fed)} and FICA takes ${usd(h85.fica)}, leaving ${usd(h85.annualNet)} a year — ${usd(h85.monthlyNet)} a month. Applying the percentages to the $85,000 salary instead would overstate the budget by ${usd(85000 / 12 - h85.monthlyNet)} a month across the three buckets.`,
        "Use the number that actually lands in the account, and include pre-tax deductions correctly: a 401(k) contribution reduces take-home but already counts toward the 20% savings target. If you run the split on take-home after a 6% 401(k) deferral and also count that deferral as savings, you will double-count it.",
      ],
    },
    {
      h2: "Three households, same rule",
      table: {
        head: ["Gross salary", "Monthly take-home", "Needs (50%)", "Wants (30%)", "Savings (20%)"],
        rows: [h55, h85, h140].map((h) => [
          usd(h.gross),
          usd(h.monthlyNet),
          usd(h.needs),
          usd(h.wants),
          usd(h.savings),
        ]),
        note:
          "Single filer, standard deduction, no state income tax, no pre-tax elections. State income tax would reduce take-home and every bucket with it.",
      },
      paras: [
        `The rule is progressive in the boring sense: the same percentages produce ${usd(h55.savings)} a month of savings at $55,000 and ${usd(h140.savings)} at $140,000. That is why high earners who say they cannot save are usually describing a wants line that grew with the salary.`,
        "It also shows the constraint at the low end. At $55,000 the whole take-home is " + usd(h55.monthlyNet) + " a month, and 50% of that is " + usd(h55.needs) + " — affordable in much of the country and tight in a coastal metro. The rule does not fail there; the housing assumption behind it does.",
      ],
    },
    {
      h2: "When housing breaks the 50%",
      paras: [
        `In a high-cost metro, rent and utilities alone can be ${HCOL_RENT_PCT}% of take-home. Add food, transport, insurance and minimum debt payments and the needs bucket lands near ${usd(hcol.needs)} on a ${usd(h85.monthlyNet)} monthly take-home — above 50% before a single want is funded.`,
        "The adjustment is arithmetic, not defeat: if needs run 52%, the remaining 48% has to be split between wants and savings. Protect the 20% savings line and let wants absorb the difference (52/18/20), or hold savings at 20% and cut wants to 18% — the point is choosing deliberately rather than letting the squeeze land silently on savings.",
      ],
      table: {
        head: ["Scenario (on " + usd(h85.monthlyNet) + " monthly take-home)", "Needs", "Wants", "Savings"],
        rows: [
          ["Standard 50/30/20", usd(h85.needs), usd(h85.wants), usd(h85.savings)],
          ["High-cost metro (52/18/20)", usd(hcol.needs), usd(hcol.wants), usd(hcol.savings)],
        ],
        note: "The savings line is held constant; the adjustment comes out of wants.",
      },
    },
    {
      h2: "The savings line is the one that gets squeezed",
      paras: [
        "Wants are flexible and visible; savings is invisible and easy to defer. That asymmetry is why most budgets that fail, fail on the 20% line. Automating the transfer on payday removes the decision, and naming the target (emergency fund, then retirement, then a specific goal) makes the line feel like a bill rather than a leftover.",
        "Order matters inside the 20%: a one-month starter buffer first, then the full employer 401(k) match — which is an immediate return no other line can match — then the rest of the emergency fund, then high-rate debt above the savings APY, then additional retirement contributions.",
      ],
    },
    {
      h2: "How to run it in practice",
      bullets: [
        "Pull the last three months of statements; average the categories rather than budgeting from the best month.",
        "Tag each transaction as needs, wants or savings — the split only works if the categories are honest.",
        "Pay the savings line first, on payday, then live inside the other two.",
        "Recalculate when take-home changes; the buckets are percentages, so a raise moves all three.",
        "Revisit once a quarter. A budget you never look at is a spreadsheet, not a plan.",
      ],
    },
    {
      h2: "Where the 20% goes, in order",
      paras: [
        "The savings line is the one that needs an order of operations, because there are several good destinations and they are not equally good. A one-month starter buffer comes first — it is what stops a car repair from becoming a credit card balance. Then the full employer 401(k) match, which is an immediate return on the money contributed and is capped by the percentage you elect rather than by what you can afford. Then the rest of the emergency fund, then any debt whose rate is above what a savings account pays, then additional retirement contributions.",
        "That order is not a preference; it follows from the returns. A match is free money, a 24% card is a guaranteed 24% return on every dollar paid, and a savings account is a modest, safe yield. If the 20% is " + usd(h85.savings) + " a month at $85,000, splitting it — for example half to the buffer and half to the match — is a plan. Leaving it as one undifferentiated number is how it becomes the leftover at the end of the month.",
      ],
    },
  ],
  faq: [
    {
      q: "Is the 50/30/20 rule based on gross or net income?",
      a: "Net. The percentages apply to take-home pay after federal income tax, FICA and state tax. On an $85,000 single-filer salary with no state income tax that is about " + usd(h85.monthlyNet) + " a month, not $7,083. If you apply the rule to gross pay you will overstate every bucket.",
    },
    {
      q: "What if my rent is more than 50% of my take-home?",
      a: "Adjust the split rather than abandoning it. Protect the 20% savings line and let wants shrink to 18% or less — a 52/18/20 split is still a plan. If housing is 60% of take-home and there is no room for savings or an emergency fund, that is a housing-cost problem, not a budgeting problem.",
    },
    {
      q: "Does 401(k) count toward the 20% savings?",
      a: "Yes — a payroll 401(k) contribution is savings even though it never reaches your bank account. Count it once: if you run the 50/30/20 split on take-home after the 401(k) deferral, include the deferral in the 20% rather than adding it on top.",
    },
    {
      q: "What counts as a need versus a want?",
      a: "Needs are the bills the household cannot function without: housing, utilities, groceries, transport to work, insurance, minimum debt payments, childcare. Wants are cancellable next month without losing housing or health coverage: subscriptions, dining out beyond the grocery base, travel, upgrades.",
    },
    {
      q: "What if my income changes from month to month?",
      a: "Run the percentages on a baseline month rather than the best month, and treat any month above baseline as a chance to fill the savings bucket. A freelancer whose worst recent month was $4,200 of take-home should budget on $4,200 — the needs bucket has to survive the lean month, not the average one. Recalculate when the baseline moves.",
    },
  ],
  sources: [
    {
      label: "Consumer Financial Protection Bureau — Budgeting",
      href: "https://www.consumerfinance.gov/consumer-tools/budgeting/",
      note: "worksheet structure and how to separate needs from wants",
      gov: true,
    },
    {
      label: "US Bureau of Labor Statistics — Consumer Expenditure Survey",
      href: "https://www.bls.gov/cex/",
      note: "average US household spending by category",
      gov: true,
    },
    {
      label: "IRS — 401(k) contribution limits 2026",
      href: "https://www.irs.gov/newsroom/401k-limit-increases-to-24500-for-2026-ira-limit-increases-to-7500",
      note: "the payroll deferral that counts toward the savings line",
      gov: true,
    },
    {
      label: "Federal Reserve — Survey of Household Economics and Decisionmaking",
      href: "https://www.federalreserve.gov/consumerscommunities/shed.htm",
      note: "how US households report saving and unexpected expenses",
      gov: true,
    },
  ],
  related: [
    {
      href: "/budget-calculator",
      label: "Budget Calculator",
      why: "Split any take-home figure into 50/30/20 and adjust the buckets.",
    },
    {
      href: "/savings-goal-calculator",
      label: "Savings Goal Calculator",
      why: "Turn the monthly savings line into a date for a specific target.",
    },
  ],
};

export default function BudgetRuleGuide() {
  return <GuideDoc doc={doc} />;
}
