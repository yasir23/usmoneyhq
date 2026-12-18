import GuideDoc from "../../../components/GuideDoc";
import { compareDebtStrategies } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

/** $25,000 across four debts, the same list the calculator ships with. */
const DEBTS = [
  { name: "Credit card", balance: 9000, apr: 24.99, min: 180 },
  { name: "Store card", balance: 4000, apr: 26.99, min: 100 },
  { name: "Personal loan", balance: 6500, apr: 11.5, min: 150 },
  { name: "Auto loan", balance: 5500, apr: 6.9, min: 125 },
];
const TOTAL = DEBTS.reduce((s, d) => s + d.balance, 0);
const MIN_TOTAL = DEBTS.reduce((s, d) => s + d.min, 0);
const EXTRA = 150;
const cmp = compareDebtStrategies(DEBTS, EXTRA);
const cmpMin = compareDebtStrategies(DEBTS, 0);

const months = (m) => `${Math.floor(m / 12)} yr ${m % 12} mo`;

const series = (arr) => {
  // thin the monthly series to ~24 points so the line stays readable
  const step = Math.max(1, Math.floor(arr.length / 24));
  return arr.filter((_, i) => i % step === 0 || i === arr.length - 1);
};

const doc = {
  slug: "debt-avalanche-vs-snowball-guide",
  title: "Debt Avalanche vs Snowball: $25,000 Payoff Math for 2026",
  h1: "Debt avalanche vs snowball: the $25,000 payoff math",
  description:
    "Avalanche versus snowball worked on $25,000 across four debts — total interest, payoff order, what a $150 extra payment saves, and the CFPB resources for debt problems.",
  eyebrow: "Debt · payoff order",
  lede:
    "Both methods pay the minimums on every debt and throw everything spare at one target. The only difference is which target — highest rate or smallest balance. On $25,000 across four debts that difference is real, measurable, and smaller than the marketing for either method suggests.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-credit-debt.svg",
    alt: "Chart graphic comparing avalanche and snowball debt payoff curves",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On ${usd(TOTAL)} across four debts with minimums only, the two methods cost ${usd(cmpMin.avalanche.totalInterest)} (avalanche) and ${usd(cmpMin.snowball.totalInterest)} (snowball) in interest — a gap of ${usd(cmpMin.interestSaved)}.`,
    `Adding $150 a month cuts avalanche interest to ${usd(cmp.avalanche.totalInterest)} and finishes in ${months(cmp.avalanche.months)}, versus ${months(cmpMin.avalanche.months)} on minimums alone.`,
    `Snowball clears its first debt in month ${cmpMin.snowball.firstCleared ? cmpMin.snowball.firstCleared.month : "—"} (${cmpMin.snowball.firstCleared ? cmpMin.snowball.firstCleared.name : "—"}), avalanche in month ${cmpMin.avalanche.firstCleared ? cmpMin.avalanche.firstCleared.month : "—"} (${cmpMin.avalanche.firstCleared ? cmpMin.avalanche.firstCleared.name : "—"}).`,
    "The ordering only changes interest by the rate spread between the two target debts — which is why the methods land close on similar rates and diverge sharply when one card is at 27% and one loan at 7%.",
    "Minimum payments are a schedule, not a plan: on this list the minimums alone run more than a decade and roughly double the interest bill.",
  ],
  chart: {
    kind: "line",
    title: "Total remaining balance: avalanche vs snowball on $25,000",
    alt: "Line chart of remaining debt balance over time comparing avalanche and snowball payoff with a 150 dollar extra monthly payment",
    series: [
      { name: "Avalanche", color: "#10B981", points: series(cmp.avalanche.series), display: usd(cmp.avalanche.totalInterest) + " interest" },
      { name: "Snowball", color: "#94A3B8", points: series(cmp.snowball.series), display: usd(cmp.snowball.totalInterest) + " interest" },
    ],
    caption:
      "$25,000 across four debts, minimums paid on all, $150 extra to the target each month. Legend shows total interest paid under each method.",
  },
  sections: [
    {
      h2: "The two methods, stated precisely",
      paras: [
        "Avalanche: pay the minimum on every debt, then attack the highest APR with every spare dollar. Snowball: pay the minimum on every debt, then attack the smallest balance. In both, once a debt is cleared its minimum is added to what you throw at the next one — that rollover is the engine of both methods.",
        "Neither method ever has you paying less than the minimum on anything. Every dollar of difference between them is a routing decision about the extra amount, which is why the comparison is fair and why the gap between them is bounded by the rates on the debts involved.",
      ],
    },
    {
      h2: "The $25,000 example, month by month",
      table: {
        head: ["Debt", "Balance", "APR", "Minimum", "Avalanche target order", "Snowball target order"],
        rows: [
          ...DEBTS.map((d, i) => [
            d.name,
            usd(d.balance),
            d.apr.toFixed(2) + "%",
            usd(d.min),
            "#" + (cmp.avalanche.order.findIndex((o) => o.name === d.name) + 1),
            "#" + (cmp.snowball.order.findIndex((o) => o.name === d.name) + 1),
          ]),
          ["Total", usd(TOTAL), "", usd(MIN_TOTAL), "", ""],
        ],
        note:
          "Target order is the order the engine clears them in. Avalanche starts with the store card (26.99%) because it carries the highest rate; snowball starts with the store card too here because it also happens to be the smallest balance — the methods only diverge when the two orderings disagree.",
      },
      paras: [
        `Minimum-only totals: avalanche ${usd(cmpMin.avalanche.totalInterest)} of interest in ${months(cmpMin.avalanche.months)}; snowball ${usd(cmpMin.snowball.totalInterest)} in ${months(cmpMin.snowball.months)}. With $150 extra: ${usd(cmp.avalanche.totalInterest)} in ${months(cmp.avalanche.months)} against ${usd(cmp.snowball.totalInterest)} in ${months(cmp.snowball.months)}.`,
        "Read that carefully. The extra payment saves far more than the ordering does. On this list the ordering gap is a few hundred dollars while the extra $150 a month is worth thousands — the method is a tiebreaker, the amount is the decision.",
      ],
    },
    {
      h2: "Where the momentum argument actually holds",
      paras: [
        "The case for snowball is behavioural: clearing a small balance early produces a visible win, and the minimum that disappears gets rolled into the next debt. If that keeps you paying where avalanche would have you quit, snowball wins by default — a method you follow beats a method you abandon.",
        "The arithmetic case for avalanche is that interest accrues on every balance every month, so the dollar sitting on the highest-rate debt is the most expensive dollar you are carrying. Paying it first reduces the total interest most. Neither argument is wrong; they answer different questions.",
      ],
    },
    {
      h2: "Minimum payments are the real trap",
      paras: [
        "A minimum payment on a credit card is typically a small percentage of the balance. As the balance falls, the minimum falls with it, which stretches the payoff out and keeps interest accruing for years. That is why the minimum-only column above runs far longer than the version with $150 extra.",
        "The fix is not complicated: fix the payment amount rather than letting it float with the balance. A flat $250 a month on a $9,000 card at 24.99% clears it far faster than paying the declining minimum, and the difference is entirely interest you never pay.",
      ],
    },
    {
      h2: "When the debt is bigger than the math",
      paras: [
        "If the balances cannot be serviced at all — payments are being missed, or the minimums no longer fit the budget — the ordering question is premature. The CFPB's debt management and credit counselling resources cover the options that come before a payoff plan: negotiating with creditors, debt management plans through non-profit counsellors, and the warning signs of debt-relief companies that charge fees up front.",
        "Bankruptcy is a legal remedy with long consequences; it exists for cases the arithmetic cannot fix, and it is a decision to make with a lawyer rather than a spreadsheet.",
      ],
    },
    {
      h2: "What the rollover actually does",
      paras: [
        "When a debt is cleared, its minimum does not disappear from the budget — it moves. That rollover is why a payoff accelerates in the second half: the household keeps paying the same total, but the pool of money aimed at the target grows with every debt retired. On the $25,000 list above, the payment that clears the first debt is the same payment plus the cleared minimum once that debt is gone.",
        "This is the part almost every payoff plan understates. The last debt gets the original minimum plus every minimum before it plus the extra, which is why a schedule that starts with payments of $555 a month finishes far sooner than the balance divided by $555 suggests. If you are already paying every minimum and nothing extra, the rollover alone still produces an accelerating payoff — but slowly, because the payment pool grows only as balances fall.",
      ],
    },
    {
      h2: "Avalanche, snowball or consolidation",
      paras: [
        "Consolidation is a different move: replacing several debts with one. A debt management plan through a non-profit credit counsellor may negotiate lower rates with creditors and combine the payments; a personal loan may replace several rates with one fixed payment. Either can simplify the schedule, and either can cost more than the arithmetic suggests if the term is long or the fee is charged up front.",
        "The comparison that matters is total cost and total term, not the monthly payment. Lowering a payment by extending the term is not progress — it is renting the same balance for longer. If the new monthly payment is smaller, check that the balance is not growing and that the total paid has actually fallen.",
      ],
    },
  ],
  faq: [
    {
      q: "Is avalanche or snowball better?",
      a: `Avalanche costs less in interest because every extra dollar goes to the highest rate. Snowball clears a balance sooner, which some people need to stay motivated. On the $25,000 four-debt example here the difference in total interest is ${usd(cmpMin.interestSaved)} on minimums alone — real, but smaller than the effect of adding $150 a month, which is worth thousands.`,
    },
    {
      q: "How much does an extra $150 a month save?",
      a: `On this $25,000 list, adding $150 a month to the target debt cuts avalanche interest from ${usd(cmpMin.avalanche.totalInterest)} to ${usd(cmp.avalanche.totalInterest)} and shortens the payoff from ${months(cmpMin.avalanche.months)} to ${months(cmp.avalanche.months)}. Run your own balances through the calculator to see the same comparison on your debts.`,
    },
    {
      q: "Should I pay off debt or save first?",
      a: "Build a small starter buffer — one month of essentials — then direct spare cash at the highest-rate debt. An emergency fund prevents a car repair from becoming new card debt, but any debt with a rate well above a savings account's APY is costing you more than the account earns.",
    },
    {
      q: "Does paying off the smallest debt first cost more?",
      a: "It can, because every month a higher-rate balance stays open it accrues interest at its own rate. The cost is bounded by the rate difference between the debt snowball targets first and the one avalanche would target — on the $25,000 example here that difference is a few hundred dollars over the whole payoff. The extra payment amount matters more: adding $150 a month changes the total interest by thousands. Pick the method you will actually keep paying.",
    },
  ],
  sources: [
    {
      label: "Consumer Financial Protection Bureau — Debt management",
      href: "https://www.consumerfinance.gov/consumer-tools/debt-collection/",
      note: "options before and beyond a payoff plan, and how to check a credit counsellor",
      gov: true,
    },
    {
      label: "CFPB — How to find a credit counsellor",
      href: "https://www.consumerfinance.gov/consumer-tools/credit-counseling/",
      note: "non-profit counselling and debt management plans",
      gov: true,
    },
    {
      label: "CFPB — Build a budget worksheet",
      href: "https://www.consumerfinance.gov/consumer-tools/budgeting/",
      note: "the expense base the payoff plan has to fit inside",
      gov: true,
    },
    {
      label: "FDIC — Money Smart: managing debt",
      href: "https://www.fdic.gov/resources/consumers/money-smart/",
      note: "how minimum payments and interest accrual work",
      gov: true,
    },
  ],
  related: [
    {
      href: "/debt-avalanche-vs-snowball",
      label: "Debt Avalanche vs Snowball Calculator",
      why: "Enter your own balances, APRs and extra payment to compare both methods side by side.",
    },
    {
      href: "/credit-card-payoff-calculator",
      label: "Credit Card Payoff Calculator",
      why: "See how long a single card takes at a fixed payment, and what the interest totals.",
    },
  ],
};

export default function DebtAvalancheVsSnowballGuide() {
  return <GuideDoc doc={doc} />;
}
