import GuideDoc from "../../../components/GuideDoc";
import { emergencyFund } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

const A = { label: "Single renter, stable salary", expenses: 3200 };
const B = { label: "Two-income homeowners", expenses: 5600 };
const C = { label: "Single freelancer, variable income", expenses: 4300 };

const fund = (h, months) => emergencyFund(h.expenses, months);

const doc = {
  slug: "emergency-fund-how-much-2026",
  title: "How Much Emergency Fund Do You Need in 2026? 3 vs 6 vs 9 Months",
  h1: "How much emergency fund do you need? 3, 6 or 9 months, sized properly",
  description:
    "3, 6 and 9-month emergency fund targets sized by household and income stability, with monthly runway worksheets, liquid account selection and the FDIC limits that apply.",
  eyebrow: "Banking & savings · 2026",
  lede:
    "The number is months of expenses, not months of income — and the expense base is the part almost everyone gets wrong. Here is how to size the target for a stable salary, a two-income household and variable freelance income, and where the money should actually sit.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-banking-savings.svg",
    alt: "Chart graphic comparing a high-yield savings balance against a national-average account",
    width: 480,
    height: 240,
  },
  takeaways: [
    `A household spending $3,200 a month needs ${usd(fund(A, 3).target)} for three months, ${usd(fund(A, 6).target)} for six and ${usd(fund(A, 9).target)} for nine.`,
    "Size against essential expenses — housing, utilities, food, transport, insurance, minimum debt payments — not against take-home pay.",
    "Six months is the default for a stable salary; nine to twelve for a single earner or variable income; three can be defensible for a two-income household with low fixed costs.",
    "Keep it in a high-yield savings account under the $250,000 FDIC limit per depositor, per bank, per ownership category — not in stocks, not in a CD you would have to break.",
    "After you use the fund, the monthly rebuild amount is the target divided by the months you want it back in.",
  ],
  chart: {
    kind: "bar",
    title: "Emergency fund target by months of coverage ($4,000 monthly essentials)",
    alt: "Bar chart showing emergency fund targets for 3, 6 and 9 months at 4,000 dollars of monthly essential expenses",
    bars: [
      { label: "3 months", value: 4000 * 3, color: "#94A3B8" },
      { label: "6 months", value: 4000 * 6, color: "#10B981" },
      { label: "9 months", value: 4000 * 9, color: "#0F766E" },
    ],
    caption:
      "Three, six and nine months of the same expense base. Change the base and every bar moves with it — the multiplier is not the variable that matters most.",
  },
  sections: [
    {
      h2: "What the fund is actually for",
      paras: [
        "An emergency fund is not an investment. It is the buffer that stops a surprise — a layoff, a transmission, a medical deductible — from turning into high-interest debt or a retirement withdrawal. Its job is availability and certainty, which is exactly why it earns a low return and is held somewhere you can reach in a day.",
        "That reframing settles most sizing arguments. The question is not what return you could earn elsewhere; it is how many months of essential spending you could cover without changing anything about your life. The interest rate on a savings account is a tiebreaker between funds that already meet the target, not the reason to hold one.",
      ],
    },
    {
      h2: "The four variables that move the number",
      paras: [
        "Income stability is the largest. A salaried employee with a month's notice and a year's severance risk is playing a different game from a freelancer whose income can drop to zero in a week. A second earner in the household reduces the probability that both incomes stop at once, which is why two-income households often sit at the low end of the range.",
        "Fixed obligations set the floor. A household with a mortgage, two car payments and childcare has a much higher monthly essential number than a renter with none of those, even at the same income — and it is the essential number, not the income, that the multiplier is applied to.",
      ],
    },
    {
      h2: "Worked sizing: three households",
      table: {
        head: ["Household", "Monthly essentials", "3 months", "6 months", "9 months"],
        rows: [
          [A.label, usd(A.expenses), usd(fund(A, 3).target), usd(fund(A, 6).target), usd(fund(A, 9).target)],
          [B.label, usd(B.expenses), usd(fund(B, 3).target), usd(fund(B, 6).target), usd(fund(B, 9).target)],
          [C.label, usd(C.expenses), usd(fund(C, 3).target), usd(fund(C, 6).target), usd(fund(C, 9).target)],
        ],
        note:
          "Essential expenses exclude discretionary spending. If your actual monthly spend is $6,500 and $2,300 of it is discretionary, your emergency fund is sized on $4,200 — not $6,500.",
      },
      paras: [
        "The same six-month rule produces " + usd(fund(A, 6).target) + " for the single renter and " + usd(fund(B, 6).target) + " for the homeowners, because the expense base differs, not the rule. That is also why copying someone else's target number is a mistake: it was computed on their life.",
        "For the freelancer, the multiplier is higher because the risk is different rather than because the expenses are. Nine months on " + usd(C.expenses) + " is " + usd(fund(C, 9).target) + ", and the interval between client payments is a cash-flow timing problem the fund is there to absorb without borrowing.",
      ],
    },
    {
      h2: "The monthly runway worksheet",
      table: {
        head: ["Line", "How to fill it in"],
        rows: [
          ["1. Housing", "Rent or mortgage payment (principal, interest, taxes, insurance)"],
          ["2. Utilities and internet", "Average of the last 12 months, not the cheapest month"],
          ["3. Food", "Groceries plus a modest dining allowance you would keep while unemployed"],
          ["4. Transport", "Car payment, insurance, fuel, or the transit pass"],
          ["5. Insurance", "Health premiums, life or disability premiums paid outside payroll"],
          ["6. Debt minimums", "Minimum payments only — the fund protects these, not extra payments"],
          ["7. Other must-pay", "Childcare, subscriptions you cannot cancel mid-term, court-ordered payments"],
          ["Monthly essentials (A)", "Sum of lines 1–7"],
          ["Current liquid balance (B)", "Cash in checking plus savings, excluding retirement and investments"],
          ["Months of runway (B ÷ A)", "The number that tells you where you stand today"],
        ],
        note:
          "Grocery receipts and bank statements from the last three months give a more honest base than memory. The runway is a division, not a formula — every calculator that treats it as more complex is adding assumptions.",
      },
      paras: [
        "The worksheet produces two numbers: what a month costs, and how many months you have. Both matter. A household with " + usd(4000) + " of essentials and " + usd(12000) + " liquid is at three months no matter how the money is split between accounts.",
      ],
    },
    {
      h2: "Where the money should sit",
      paras: [
        "A high-yield savings account is the standard answer: liquid, federally insured and paying a rate that at least tracks inflation. Keep it in a separate account from the checking account you spend from, so the buffer is visible and the transfer takes a day rather than being instantaneous.",
        "The insurance limit is per depositor, per bank, per ownership category: $250,000. A larger fund should be spread across more than one insured bank, because the limit applies to each institution separately. Treasury bills and money market funds are not FDIC-insured; a Treasury is backed by the federal government and a money market fund at a broker may not be insured at all, which matters for money whose entire job is certainty.",
      ],
    },
    {
      h2: "How to build it without stalling",
      bullets: [
        "Automate a transfer on payday rather than saving what is left at the end of the month.",
        "Name the target in the account — many banks let you label sub-accounts — so the balance is a progress bar, not loose cash.",
        "Treat a raise as a chance to fill the gap: the target moves with expenses, so recalculate once a year.",
        "Refill after use before adding new savings goals; a fund that stays depleted is the same as no fund.",
        "If debt has a rate above roughly a savings APY, hold a starter fund of one month and split the rest between debt and the buffer.",
      ],
    },
    {
      h2: "The rebuild after you use it",
      paras: [
        "The fund's second job starts the day you spend it. A household that used three months of a six-month fund is not back to zero, but it is back below the line, and the refill is a monthly number rather than a vague intention: the gap divided by the number of months you want it closed in. A " + usd(3000) + " gap rebuilt over six months is " + usd(500) + " a month.",
        "Two rules make the rebuild real. Pause other savings goals until the buffer is back at target — a brokerage contribution while the emergency fund is empty is the wrong order. And treat the refill as a line item in the budget, the same way a car payment is, so it does not depend on what is left over at the end of the month.",
        "A small buffer and a plan beats a large target you never reach. One month of essentials is enough to stop a minor emergency from becoming revolving debt; from there, each additional month lowers the probability that the next surprise touches a credit card.",
      ],
    },
  ],
  faq: [
    {
      q: "Should an emergency fund be 3 or 6 months of expenses?",
      a: "Six months is the default for a salaried single earner. Three months is defensible for a two-income household with low fixed obligations; nine to twelve months suits a single earner, a freelancer, or anyone whose income is commission-based. The rule is a starting point that you adjust for income stability and fixed obligations.",
    },
    {
      q: "Is emergency fund money based on income or expenses?",
      a: "Expenses — and specifically essential expenses. Housing, utilities, food, transport, insurance and minimum debt payments are what has to keep being paid during a job loss. Discretionary spending is the part you can cut, so including it inflates the target without making you safer.",
    },
    {
      q: "Where should I keep my emergency fund?",
      a: "A high-yield savings account at an FDIC-insured bank, in a separate account from your spending account. It is liquid, insured up to $250,000 per depositor, per bank, per ownership category, and earns more than a standard checking account. Keep it out of stocks and out of a CD whose early-withdrawal penalty would cost you when you need the money most.",
    },
  ],
  sources: [
    {
      label: "FDIC — Deposit Insurance FAQs",
      href: "https://www.fdic.gov/resources/deposit-insurance/faq/",
      note: "$250,000 per depositor, per insured bank, per ownership category",
      gov: true,
    },
    {
      label: "Consumer Financial Protection Bureau — Budgeting and emergency savings",
      href: "https://www.consumerfinance.gov/consumer-tools/budgeting/",
      note: "spending worksheet structure and building an emergency buffer",
      gov: true,
    },
    {
      label: "Federal Reserve — Survey of Household Economics and Decisionmaking",
      href: "https://www.federalreserve.gov/consumerscommunities/shed.htm",
      note: "how many US households could cover a $400 unexpected expense",
      gov: true,
    },
  ],
  related: [
    {
      href: "/emergency-fund-calculator",
      label: "Emergency Fund Calculator",
      why: "Set monthly expenses and months of coverage to get the target instantly.",
    },
    {
      href: "/high-yield-savings-calculator",
      label: "High-Yield Savings Calculator",
      why: "See what the fund earns while it sits, against a national-average account.",
    },
  ],
};

export default function EmergencyFundGuide() {
  return <GuideDoc doc={doc} />;
}
