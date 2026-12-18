import GuideDoc from "../../../components/GuideDoc";
import { homeAffordability, monthlyPayment, pmiCalculator, dti } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

const RATE = 6.5;
const YEARS = 30;
const DOWN = 25000;
const DEBT = 500;

const hh = (income) => {
  const a = homeAffordability(income, DEBT, DOWN, RATE, YEARS);
  return { income, monthly: income / 12, budget: a.housingBudget, price: a.maxPrice, loan: a.maxLoan, payment: a.monthlyPayment };
};
const h90 = hh(90000);
const h150 = hh(150000);
const h220 = hh(220000);

/** PITI on a $400,000 home with 10% down. */
const PRICE = 400000;
const LOAN = PRICE * 0.9;
const pi = monthlyPayment(LOAN, RATE, 360);
const pmi = pmiCalculator(PRICE, 10, RATE, 30);
const TAX_ANNUAL = PRICE * 0.01;
const INS_ANNUAL = 1800;
const taxMo = TAX_ANNUAL / 12;
const insMo = INS_ANNUAL / 12;
const piti = pi + pmi.pmiMonthly + taxMo + insMo;
const front = dti(PRICE ? 150000 / 12 : 1, piti, 0).frontRatio;

const doc = {
  slug: "how-much-house-can-i-afford-2026",
  title: "How Much House Can I Afford in 2026? 28/36 Rule With Real Numbers",
  h1: "How much house can I afford in 2026? The 28/36 rule, worked properly",
  description:
    "The 28/36 debt-to-income rule applied to $90,000, $150,000 and $220,000 households, with a full PITI + PMI breakdown on a $400,000 home and what lenders actually count.",
  eyebrow: "Borrowing & housing · 2026",
  lede:
    "Affordability is a ratio question, not a feeling. Lenders cap the share of your gross monthly income that housing costs can take, then cap total debt including housing. The number they land on is your ceiling — and the monthly payment it implies is not the same as the monthly cost you will actually pay.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-banking-savings.svg",
    alt: "Chart graphic comparing balances over time for a savings account and a national-average account",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On a $150,000 income with $25,000 down, a $500 car payment and a 6.5% 30-year rate, the 28/36 rule supports roughly ${usd(h150.price)} of house and about ${usd(h150.payment)} a month in housing cost.`,
    `The same rule gives about ${usd(h90.price)} at $90,000 of income and ${usd(h220.price)} at $220,000 — the down payment and the non-housing debt move the answer as much as income does.`,
    "Front-end ratio is housing cost over gross monthly income (28% guideline); back-end ratio is all debt payments over gross monthly income (36% guideline).",
    `On a $400,000 home with 10% down at ${RATE}%, principal and interest is ${usd(pi)}, and the full PITI including tax, insurance and PMI is about ${usd(piti)}.`,
    "The affordability ceiling is what a lender will approve, not what leaves you comfortable — maintenance, moving costs and the tax deduction question are not in the ratio.",
  ],
  chart: {
    kind: "bar",
    title: "PITI breakdown: $400,000 home, 10% down, 6.5% 30-year",
    alt: "Bar chart of a monthly housing payment broken into principal and interest, property tax, homeowners insurance and mortgage insurance",
    bars: [
      { label: "Principal + interest", value: pi, color: "#10B981" },
      { label: "Property tax", value: taxMo, color: "#64748B" },
      { label: "Home insurance", value: insMo, color: "#94A3B8" },
      { label: "PMI", value: pmi.pmiMonthly, color: "#475569" },
    ],
    caption:
      "Property tax assumed at 1.0% of value a year and insurance at $1,800 a year — assumptions, not quotes. PMI is modelled at 0.5% of the loan a year, the engine's convention for a down payment under 20%.",
  },
  sections: [
    {
      h2: "What the 28/36 rule actually measures",
      paras: [
        "The front-end ratio is housing cost divided by gross monthly income; the guideline is 28%. Housing cost means principal, interest, property tax and insurance — PITI — and any mortgage insurance or association dues. The back-end ratio is every debt payment divided by gross monthly income, housing included, with a 36% guideline.",
        "Gross monthly income means before tax. A household earning $150,000 has $12,500 a month of gross income, so 28% is $3,500 of housing cost and 36% is $4,500 of total debt payments. Those two numbers are the entire rule, and the second one is usually the binding constraint once a car loan or student loan exists.",
      ],
    },
    {
      h2: "Three households, same assumptions",
      table: {
        head: ["Household income", "Gross monthly", "28% housing budget", "Max price", "Est. monthly housing cost"],
        rows: [h90, h150, h220].map((h) => [
          usd(h.income),
          usd(h.monthly),
          usd(h.budget),
          usd(h.price),
          usd(h.payment),
        ]),
        note:
          "Assumes $25,000 down, $500 a month of other debt payments, a 6.5% 30-year rate and 1.5% a year of tax and insurance. The engine solves for the price whose payment plus those costs fits the 28/36 budget.",
      },
      paras: [
        `Income moves the ceiling, but not in a straight line: the $90,000 household's budget is ${usd(h90.budget)} a month and the $220,000 household's is ${usd(h220.budget)}, and the price difference is larger than the income difference because the fixed $500 debt payment is a bigger share of the smaller budget.`,
        "That is why paying off a car loan before a mortgage application changes the answer more than saving the same amount for a larger down payment. The debt payment reduces the housing budget twice: once through the 36% back-end cap, and again because a bigger down payment on a bigger price only moves the loan.",
      ],
    },
    {
      h2: "The payment is PITI, not principal and interest",
      paras: [
        `On a $400,000 home with 10% down at ${RATE}% for 30 years, principal and interest is ${usd(pi)} a month. Add property tax at an assumed 1.0% of value (${usd(taxMo)}), homeowners insurance at an assumed $1,800 a year (${usd(insMo)}) and mortgage insurance at 0.5% of the loan (${usd(pmi.pmiMonthly)}), and the monthly cost is about ${usd(piti)}.`,
        "The gap between the two numbers is what surprises first-time buyers: the loan payment is the part that amortizes, but the escrow components are collected with it. Property tax and insurance also rise over time — they are not fixed for thirty years the way the rate is.",
      ],
    },
    {
      h2: "PMI, and when it goes away",
      paras: [
        `With 10% down the loan is 90% of the purchase price, which is above the 80% threshold most lenders want, so private mortgage insurance is required. On this example it is ${usd(pmi.pmiMonthly)} a month — and it is not a small line item over a few years.`,
        `PMI is cancellable once the loan-to-value ratio reaches the threshold your lender's rules and federal law set: you can request cancellation at 80% loan-to-value, and the servicer must terminate it automatically at 78% based on the original amortization schedule. The engine estimates the cancellation month at ${pmi.monthsUntilCancel ? pmi.monthsUntilCancel : "—"} on this loan and a total PMI cost of ${usd(pmi.totalPMI)}.`,
      ],
    },
    {
      h2: "What the ratio does not include",
      bullets: [
        "Maintenance and repairs: a common budgeting convention is 1% of home value a year, which is not in PITI.",
        "Utilities: heating, cooling, water and internet can be higher in a house than a rental.",
        "HOA dues and special assessments, which count against the back-end ratio and are not part of the loan payment.",
        "Moving costs, closing costs (2-5% of the price) and the initial escrow deposit, which are cash at signing.",
        "The tax treatment of mortgage interest, which changes the effective cost and depends on whether you itemize.",
      ],
    },
    {
      h2: "How to run your own numbers",
      paras: [
        "Start with gross monthly income, subtract every recurring debt payment from it, and take the smaller of two numbers: 28% of income, or 36% of income minus the other debt payments. That is the monthly housing cost you can carry, not the price you can offer.",
        "Then work backwards. Enter the price, rate, term and down payment into the mortgage calculator to get the principal-and-interest payment, add property tax and insurance for the address (they are public records in a way the price is not), and add PMI if the down payment is below 20%. If the total is above the budget from the first step, the price is above what you can afford.",
      ],
    },
    {
      h2: "What a half-point of rate does to the same house",
      paras: [
        `The affordability ceiling is calculated at the rate you can lock. On the same ${usd(LOAN)} loan, a 7.0% rate produces a principal-and-interest payment of ${usd(monthlyPayment(LOAN, 7, 360))} against ${usd(pi)} at ${RATE}% — ${usd(monthlyPayment(LOAN, 7, 360) - pi)} a month, or ${usd((monthlyPayment(LOAN, 7, 360) - pi) * 12)} a year, for the same house.`,
        "That difference does not come out of the down payment; it comes out of the price the 28/36 budget can support. A household budgeted at $3,500 a month of housing cost can afford a smaller loan at 7% than at 6.5%, which is why the same family gets a different answer from the same calculator in different rate environments — and why a rate lock matters as much as a purchase price.",
        "It also explains the refinance decision later: a drop of half a point on a large balance is worth more than most closing-cost line items, but only if you keep the loan long enough to recoup the cost. Break-even is the number that decides it, computed as closing costs divided by the monthly saving.",
      ],
    },
  ],
  faq: [
    {
      q: "How much house can I afford on $150,000 a year?",
      a: `On $150,000 gross with $25,000 down, $500 a month of other debt and a 6.5% 30-year rate, the 28/36 rule supports a price near ${usd(h150.price)} with an estimated housing cost of about ${usd(h150.payment)} a month including tax and insurance. Reduce the other debt and the number rises; increase it and the number falls.`,
    },
    {
      q: "What is the difference between the front-end and back-end ratio?",
      a: "The front-end ratio is housing cost over gross monthly income, with 28% as the usual guideline. The back-end ratio is all debt payments including housing over gross monthly income, with 36% as the guideline. Lenders look at both, and the back-end ratio is often the one that limits how much you can borrow.",
    },
    {
      q: "Does a bigger down payment always help?",
      a: "It lowers the loan and therefore the payment, and at 20% down it removes private mortgage insurance. But between 5% and 20% down the payment drop per dollar saved is small compared with paying off a car loan, which cuts the back-end ratio directly. Run both changes in the calculator to see which moves your number more.",
    },
    {
      q: "How much house can I afford on $90,000 a year?",
      a: `On $90,000 gross with $25,000 down, $500 a month of other debt and a 6.5% 30-year rate, the 28/36 rule supports a price near ${usd(h90.price)} with an estimated monthly housing cost of about ${usd(h90.payment)} including tax and insurance. The 28% housing budget is ${usd(h90.budget)} a month — that is the number the price is solved from, not the other way round.`,
    },
  ],
  sources: [
    {
      label: "Consumer Financial Protection Bureau — How much can I afford?",
      href: "https://www.consumerfinance.gov/owning-a-home/explore/mortgage-calculators/",
      note: "affordability calculators and the debt-to-income framework",
      gov: true,
    },
    {
      label: "CFPB — What is a debt-to-income ratio?",
      href: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-en-1791/",
      note: "definition of front-end and back-end ratios and how lenders use them",
      gov: true,
    },
    {
      label: "CFPB — Purchasing a house",
      href: "https://www.consumerfinance.gov/owning-a-home/",
      note: "closing costs, escrow and the Loan Estimate",
      gov: true,
    },
    {
      label: "Fannie Mae — Selling Guide: debt-to-income ratios",
      href: "https://selling-guide.fanniemae.com/",
      note: "the conventional underwriting limits lenders apply",
      gov: false,
    },
  ],
  related: [
    {
      href: "/home-affordability-calculator",
      label: "Home Affordability Calculator",
      why: "Enter income, debts and down payment to get the 28/36 price ceiling.",
    },
    {
      href: "/mortgage-calculator",
      label: "Mortgage Calculator",
      why: "Turn a price into the monthly payment, total interest and amortization schedule.",
    },
  ],
};

export default function HowMuchHouseGuide() {
  return <GuideDoc doc={doc} />;
}
