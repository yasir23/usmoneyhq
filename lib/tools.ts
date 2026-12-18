// lib/tools.ts — the scalable programmatic-SEO core.
// One registry drives: pages, metadata, JSON-LD schema, sitemap, API, forms, FAQ, related links.
// Adding tool #9 = adding one entry here (+ optional explicit page). Everything else is automatic.

import {
  money,
  federalTax,
  fica,
  stateTax,
  TAX_YEAR,
  SS_WAGE_BASE,
  paycheckBreakdown,
  debtPayoff,
  dti,
  pmiCalculator,
  helocPayment,
  helocAvailable,
  refinanceAnalysis,
  retirementProjection,
  creditCardMinPayment,
  childSupportEstimate,
  concreteNeeds,
  tdee,
  waterIntake,
  sleepCycles,
  bodyFat,
  paintNeeds,
  mulchNeeds,
  salaryPercentile,
  homeAffordability,
  GRADE_POINTS,
  gpaCalculate,
  dueDate,
  examScoreNeeded,
  percentageCalc,
  compoundInterest,
  cdMaturity,
  hysaCompare,
  compareDebtStrategies,
  EXAMPLE_DEBTS,
  rothVs401k,
  overtimePay,
  overtimeDeduction,
  marginalRate,
  STD_DEDUCTION,
  tipCalc,
  amortizedPayment,
  savingsGoal,
  netWorth,
  hourlyToSalary,
  gasCost,
  squareFootage,
  electricityCost,
  bmiCalc,
  simpleInterest,
  budgetSplit,
  discountPrice,
  salesTaxAmount,
  inflationValue,
  mpgCalc,
  rentVsBuy,
  retirement401k,
  emergencyFund,
  closingCosts,
  carAffordability,
  dividendIncome,
  propertyTax,
  capitalGains,
  salaryToHourly,
  amortizationSummary,
  yearlyAmortization,
  roiCalc,
  markupCalc,
  marginCalc,
  college529,
  homeEquity,
  taxBracketCalc,
  investmentReturn,
  ruleOf72,
  salaryRaise,
  loanWithExtra,
  socialSecurityEstimate,
  debtSnowball,
  leaseVsBuy,
  mortgagePoints,
  pricePerSqft,
  constructionCost,
  calorieDeficit,
  loanCompare,
  savingsRateTimeline,
  taxRefundEstimate,
  stockProfit,
  investmentProperty,
  escrowEstimate,
  commissionCalc,
  rmdEstimate,
  savingsBondValue,
  tileNeeds,
  fenceNeeds,
  gravelNeeds,
  carpetNeeds,
  wallpaperNeeds,
  sodNeeds,
  drywallNeeds,
  heartRate,
  percentChange,
  moneyLasts,
  movingCost,
  lifeInsuranceNeeds,
  remodelCost,
  daysBetween,
  timeDuration,
  mileageReimbursement,
  retirementAge,
  breakEven,
  NO_INCOME_TAX_STATES,
  US_STATES,
} from "./calc.ts";
import { STATES } from "./states.ts";

export const SITE_URL = "https://usmoneyhq.com";
export const SITE_NAME = "US Money HQ";
export const SITE_DESC = "Free, fast US financial calculators, money tools, and cost-of-living data. Mortgage, auto loan, salary, tax, TDEE and more. No sign-up.";

export type ResultRow = { label: string; value: string; highlight?: boolean };

export type ToolField =
  | {
      key: string;
      label: string;
      type: "number";
      default: number;
      min?: number;
      max?: number;
      step?: number;
      prefix?: string;
      inputMode?: "decimal" | "numeric";
    }
  | {
      key: string;
      label: string;
      type: "select";
      default: string | number;
      options: { value: string | number; label: string }[];
    };

export type ToolDef = {
  slug: string;
  title: string; // <title>
  shortTitle: string; // card + breadcrumb
  description: string; // meta description + schema
  h1: string;
  sub: string;
  fields: ToolField[];
  compute: (v: Record<string, number | string>) => ResultRow[];
  note?: string;
  faq: { q: string; a: string }[];
  related: string[];
};

const moneyRow = (label: string, n: number, highlight = false): ResultRow => ({
  label,
  value: money(n),
  highlight,
});

export const TOOLS: ToolDef[] = [
  {
    slug: "mortgage-calculator",
    title: "Mortgage Calculator 2026 — Monthly Payment & Amortization | US Money HQ",
    shortTitle: "Mortgage Calculator",
    description:
      "Free US mortgage calculator: monthly payment, total interest, amortization schedule, and what extra monthly payments save.",
    h1: "Mortgage Calculator",
    sub: "Estimate your monthly payment, total interest, and amortization schedule for a US home loan.",
    fields: [
      { key: "amount", label: "Home price (USD)", type: "number", default: 400000, min: 10000, step: 1000, inputMode: "numeric" },
      { key: "down", label: "Down payment (%)", type: "number", default: 20, min: 0, max: 100, step: 0.5, inputMode: "decimal" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 6.5, min: 0, step: 0.01, inputMode: "decimal" },
      {
        key: "years",
        label: "Loan term (years)",
        type: "select",
        default: 30,
        options: [
          { value: 15, label: "15 years" },
          { value: 20, label: "20 years" },
          { value: 30, label: "30 years" },
        ],
      },
      { key: "extra", label: "Extra monthly payment (USD)", type: "number", default: 0, min: 0, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const amount = Number(v.amount) || 0;
      const downPct = Number(v.down) || 0;
      const rate = Number(v.rate) || 0;
      const years = Number(v.years) || 30;
      const extra = Number(v.extra) || 0;
      const principal = Math.max(0, amount - (amount * downPct) / 100);
      const payment = principal * (rate / 100 / 12) > 0 || rate === 0 ? monthlyPaymentSafe(principal, rate, years * 12) : 0;
      const rows = [moneyRow("Loan amount", principal), moneyRow("Monthly payment", payment, true)];
      if (principal > 0 && years > 0) {
        const sched = amortSafe(principal, rate, years * 12);
        const totalInterest = sched.reduce((a, r) => a + r.interest, 0);
        rows.push(moneyRow("Total interest", totalInterest));
        rows.push(moneyRow("Total paid", principal + totalInterest));
        if (extra > 0) {
          // Extra principal: the contract payment plus the extra, iterated to payoff.
          // The 1-cent tolerance stops floating-point residue adding a phantom month.
          const monthlyRate = rate / 100 / 12;
          const monthlyTotal = payment + extra;
          let bal = principal;
          let months = 0;
          let interestWithExtra = 0;
          while (bal > 0.01 && months < 1200) {
            const interest = bal * monthlyRate;
            interestWithExtra += interest;
            bal = bal + interest - monthlyTotal;
            months++;
          }
          rows.push({ label: "Payoff time with extra", value: Math.floor(months / 12) + " yrs " + (months % 12) + " mo" });
          rows.push(moneyRow("Interest saved with extra", Math.max(0, totalInterest - interestWithExtra)));
          rows.push(moneyRow("Total paid with extra", principal + interestWithExtra));
        }
      }
      return rows;
    },
    note: "Estimate only. Does not include property taxes, insurance, or PMI.",
    faq: [
      { q: "What is a good mortgage rate in 2026?", a: "Rates vary with the economy and your credit profile. Compare offers from at least three lenders and consider whether a 15-year or 30-year term fits your budget." },
      { q: "Does this include property tax and insurance?", a: "No. Your full monthly payment (PITI) also includes property taxes, homeowners insurance, and possibly PMI if your down payment is under 20%." },
      { q: "How does the amortization schedule work?", a: "Early payments go mostly to interest; later payments go mostly to principal. The schedule shows exactly how much of each payment reduces your balance." },
      { q: "How much does an extra monthly payment save on a mortgage?", a: "Every extra dollar goes to principal, so it also removes all the interest that dollar would have earned for the remaining term — which is why the same $100 is worth more in year one than in year twenty. On this calculator's defaults (a $400,000 home, 20% down, so a $320,000 loan at 6.5% over 30 years) the payment is $2,022.62 and total interest is $408,142.36. Adding $100 a month clears the loan in 314 months instead of 360 — 3 years and 10 months earlier — and cuts total interest to $346,443.89, a saving of $61,698.47. At $200 a month it is paid off in 281 months with $302,713.69 of interest, $105,428.67 saved; at $500 a month, in 216 months with $185,552.45 saved. Two things decide whether you actually capture that: the extra must be applied to principal (some servicers hold it as a credit toward the next payment unless you instruct otherwise), and if you have an escrow account the extra has to be directed to the loan rather than to escrow." },
      { q: "Can I use this for a VA loan?", a: "Yes — VA loans require zero down payment and no PMI, but include a one-time funding fee (2.15-3.3% for most buyers). Set down payment to 0% and ignore the PMI estimate; add the funding fee into the loan amount for a closer number." },
    ],
    related: ["pmi-calculator", "heloc-calculator", "dti-calculator", "refinance-calculator"],
  },
  {
    slug: "auto-loan-calculator",
    title: "Auto Loan Calculator 2026 — Payment & Car Loan Interest Deduction | US Money HQ",
    shortTitle: "Auto Loan Calculator",
    description: "Free US auto loan calculator: monthly car payment, total interest, and the 2026 car loan interest deduction (up to $10,000).",
    h1: "Auto Loan Calculator",
    sub: "Monthly car payment, total loan cost, and the new car loan interest deduction.",
    fields: [
      { key: "price", label: "Vehicle price (USD)", type: "number", default: 35000, min: 1000, step: 500, inputMode: "numeric" },
      { key: "down", label: "Down payment (USD)", type: "number", default: 5000, min: 0, step: 500, inputMode: "numeric" },
      { key: "tradeIn", label: "Trade-in value (USD)", type: "number", default: 0, min: 0, step: 500, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 7.2, min: 0, step: 0.01, inputMode: "decimal" },
      {
        key: "term",
        label: "Loan term (months)",
        type: "select",
        default: 60,
        options: [
          { value: 36, label: "36 months" },
          { value: 48, label: "48 months" },
          { value: 60, label: "60 months" },
          { value: 72, label: "72 months" },
          { value: 84, label: "84 months" },
        ],
      },
      { key: "extra", label: "Extra monthly payment (USD)", type: "number", default: 0, min: 0, step: 10, inputMode: "numeric" },
    ],
    compute: (v) => {
      const price = Number(v.price) || 0;
      const down = Number(v.down) || 0;
      const tradeIn = Number(v.tradeIn) || 0;
      const rate = Number(v.rate) || 0;
      const term = Number(v.term) || 60;
      const principal = Math.max(0, price - down - tradeIn);
      const extra = Number(v.extra) || 0;
      if (extra > 0) {
        const r = loanWithExtra(principal, rate, term, extra);
        return [
          moneyRow("Loan amount", principal),
          moneyRow("Monthly payment (base)", r.payment, true),
          moneyRow("With extra $" + extra + "/mo", r.payment + extra),
          { label: "Payoff time", value: r.years + " yrs " + r.remMonths + " mo" },
          moneyRow("Interest saved", r.interestSaved),
        ];
      }
      const payment = monthlyPaymentSafe(principal, rate, term);
      const totalPaid = payment * term;
      return [
        moneyRow("Loan amount", principal),
        moneyRow("Monthly payment", payment, true),
        moneyRow("Total interest", Math.max(0, totalPaid - principal)),
        moneyRow("Total cost", totalPaid + down + tradeIn),
      ];
    },
    note: "Estimate only. Fees, taxes, and dealer add-ons not included. Add an extra monthly payment to see how much interest you save. New from 2025: interest on a US-assembled new vehicle is deductible up to $10,000 (IRC section 163(h)(4)).",
    faq: [
      { q: "Should I choose a 60-month or 72-month car loan?", a: "Shorter terms (48-60 months) typically have lower rates and cost less overall. 72-84 month terms lower the monthly payment but increase total interest and the risk of being upside-down." },
      { q: "What is a good auto loan rate in 2026?", a: "Rates depend on your credit score, the lender, and whether the loan is new or used. Pre-qualify with multiple lenders before visiting the dealership." },
      { q: "Does paying extra each month help?", a: "Yes — extra principal payments shorten the loan and slash interest. $50/month extra on a $30,000 loan at 7% over 60 months saves $532.64 and cuts 5 months off the term; $100/month saves $972.33 and cuts 10 months. A longer original term gives extra payments more interest to beat: on the 72-month version of the same loan $100/month saves $1,381.99 and cuts 14 months." },
      { q: "Is car loan interest tax deductible in 2026?", a: "Partly, and only for a new vehicle. IRC section 163(h)(4) allows a deduction of up to $10,000 of interest on a loan taken out after 31 December 2024 to buy a new passenger vehicle for personal use, for tax years 2025 through 2028. The vehicle must have been assembled in the United States and the loan must be secured by a first lien on it. Leases, fleet and commercial loans, salvage or scrap vehicles, and loans on used vehicles do not qualify, and you must report the VIN on your return. The deduction phases out by $200 for every $1,000 of modified AGI above $100,000 ($200,000 joint) and disappears entirely at $150,000 ($250,000 joint)." },
      { q: "How much would the car loan interest deduction save me?", a: "At this calculator's defaults — a $35,000 vehicle, $5,000 down, 7.2% over 60 months — you finance $30,000 and pay about $1,992 of interest in the first year. That is inside the $10,000 cap and worth roughly $438 of tax at a 22% marginal rate. The benefit is a deduction, not a credit, so your marginal rate sets its value, and the cap rarely binds on a single car loan: total interest on this loan across all five years is only about $5,812." },
    ],
    related: ["mortgage-calculator", "debt-payoff-calculator", "dti-calculator"],
  },
  {
    slug: "salary-after-tax-calculator",
    title: "Salary After Tax Calculator 2026 — Take-Home Pay by State | US Money HQ",
    shortTitle: "Salary After Tax Calculator",
    description: "Free US salary calculator: estimate federal, FICA, and state taxes and your monthly take-home pay. 2026 tax year, all 50 states.",
    h1: "Salary After Tax Calculator",
    sub: "Estimate your federal, FICA, and state taxes and monthly take-home pay.",
    fields: [
      { key: "salary", label: "Annual salary (USD)", type: "number", default: 75000, min: 0, step: 1000, inputMode: "numeric" },
      {
        key: "state",
        label: "State",
        type: "select",
        default: "TX",
        options: US_STATES.map((s) => ({ value: s, label: s })),
      },
      {
        key: "filing",
        label: "Filing status",
        type: "select",
        default: "single",
        options: [
          { value: "single", label: "Single" },
          { value: "married", label: "Married filing jointly" },
        ],
      },
    ],
    compute: (v) => {
      const salary = Number(v.salary) || 0;
      const state = String(v.state);
      const filing = v.filing === "married" ? "married" : "single";
      const fed = federalTax(salary, filing);
      const f = fica(salary, filing);
      const st = stateTax(salary, state, filing);
      const totalTax = fed.tax + f.total + st.tax;
      const takeHome = salary - totalTax;
      return [
        moneyRow("Take-home (annual)", takeHome, true),
        moneyRow("Per month", takeHome / 12),
        moneyRow("Per bi-weekly paycheck", takeHome / 26),
        moneyRow("Federal income tax", fed.tax),
        moneyRow("Social Security + Medicare", f.total),
        { label: `State tax (${state})`, value: money(st.tax) },
      ];
    },
    note: "Estimate only — does not include 401(k), insurance, or credits.",
    faq: [
      { q: "Which states have no income tax?", a: `Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington, and Wyoming do not impose a state income tax: ${NO_INCOME_TAX_STATES.join(", ")}.` },
      { q: "Why does my actual paycheck differ?", a: "Employers also deduct 401(k) contributions, health insurance premiums, and other benefits. This calculator shows a clean estimate before those deductions." },
      { q: "What tax brackets are used?", a: `The calculator uses ${TAX_YEAR} federal brackets with the standard deduction ($16,100 single / $32,200 married filing jointly). State income tax is computed from each state's own rate schedule: flat-rate states at their exact rate, progressive states interpolated across their marginal range. It excludes state bracket thresholds, deductions, credits and local or city income taxes, so treat the state line as an estimate.` },
    ],
    related: ["paycheck-calculator", "mortgage-calculator", "dti-calculator"],
  },
  {
    slug: "paycheck-calculator",
    title: "Paycheck Calculator 2026 — Take-Home Pay per Paycheck | US Money HQ",
    shortTitle: "Paycheck Calculator",
    description: "Free US paycheck calculator: estimate your federal, FICA, and state deductions and net pay per paycheck. Weekly, biweekly, semimonthly, monthly.",
    h1: "Paycheck Calculator",
    sub: "Estimate your take-home pay per paycheck after federal, FICA, and state taxes.",
    fields: [
      { key: "salary", label: "Annual salary (USD)", type: "number", default: 75000, min: 0, step: 1000, inputMode: "numeric" },
      {
        key: "state",
        label: "State",
        type: "select",
        default: "TX",
        options: US_STATES.map((s) => ({ value: s, label: s })),
      },
      {
        key: "filing",
        label: "Filing status",
        type: "select",
        default: "single",
        options: [
          { value: "single", label: "Single" },
          { value: "married", label: "Married filing jointly" },
        ],
      },
      {
        key: "periods",
        label: "Pay frequency",
        type: "select",
        default: 26,
        options: [
          { value: 52, label: "Weekly (52/year)" },
          { value: 26, label: "Biweekly (26/year)" },
          { value: 24, label: "Semimonthly (24/year)" },
          { value: 12, label: "Monthly (12/year)" },
        ],
      },
    ],
    compute: (v) => {
      const salary = Number(v.salary) || 0;
      const state = String(v.state);
      const filing = v.filing === "married" ? "married" : "single";
      const periods = Number(v.periods) || 26;
      const r = paycheckBreakdown(salary, state, filing, periods);
      return [
        moneyRow("Net pay", r.net, true),
        moneyRow("Gross pay", r.gross),
        moneyRow("Federal income tax", r.federal),
        moneyRow("Social Security + Medicare", r.fica),
        { label: `State tax (${state})`, value: money(r.state) },
      ];
    },
    note: "Estimate only. 401(k), insurance, and credits not included.",
    faq: [
      { q: "Why is my paycheck different from this estimate?", a: "Employers deduct pre-tax benefits like 401(k), health insurance, and HSA/FSA contributions. Your W-4 withholding choices also affect each check." },
      { q: "How many paychecks do I get in a year?", a: "It depends on pay frequency: 52 weekly, 26 biweekly, 24 semimonthly, or 12 monthly. Biweekly and semimonthly are easy to mix up — biweekly is every two weeks (26 checks), semimonthly is two fixed dates a month (24 checks). Annual take-home is the same either way; only the amount per check changes. On a $75,000 salary in Texas, biweekly pays $2,368.94 net per check and semimonthly pays $2,566.35, and both total roughly $61,592 a year." },
      { q: "Is this gross pay or net pay?", a: "Both are shown. Gross pay is your salary divided by the number of pay periods; net pay is what actually lands in your account after federal income tax, Social Security, Medicare, and state tax. On $75,000 in Texas with 26 pay periods that is $2,884.62 gross and $2,368.94 net per check." },
      { q: "Does this work for a federal employee's paycheck?", a: "For the tax layers, yes. A federal civilian employee pays the same federal income tax brackets and the same FICA as a private-sector worker, so the federal, FICA and state figures here match the ones on your Leave and Earnings Statement. On $75,000, single, in Texas that is $7,670.00 of federal income tax and $5,737.50 of FICA ($4,650.00 Social Security plus $1,087.50 Medicare), leaving $61,592.50 a year, or $2,368.94 per biweekly check. What this calculator does not include is the withholding specific to federal service: the FERS Basic Benefit contribution (4.4% of salary for FERS-FRAE employees hired since 2014 — $3,300 a year on $75,000), your TSP election, and FEHB premiums. Subtract the 4.4% FERS contribution alone and the biweekly figure falls to $2,242.02." },
      { q: "Does this work for military pay?", a: "Only for the taxable part. Basic pay is taxable and is covered by the federal and FICA columns here, but military allowances are not: Basic Allowance for Housing (BAH), Basic Allowance for Subsistence (BAS) and combat-zone pay are excluded from federal income tax and from FICA wages, so entering them would overstate your tax. Enter taxable basic pay plus any taxable special pay instead. State tax is also handled differently — under the Servicemembers Civil Relief Act your state of legal residence, not your duty station, sets the state tax on military pay, so set the state field to your home of record (and if that state has no income tax, expect no state withholding)." },
    ],
    related: ["salary-after-tax-calculator", "debt-payoff-calculator", "dti-calculator"],
  },
  {
    slug: "debt-payoff-calculator",
    title: "Debt Payoff Calculator 2026 — How Long to Pay Off Debt | US Money HQ",
    shortTitle: "Debt Payoff Calculator",
    description: "Free US debt payoff calculator: see how long it takes to pay off credit card debt, total interest, and how extra payments speed things up.",
    h1: "Debt Payoff Calculator",
    sub: "See how long it takes to clear your debt and how much extra payments save you.",
    fields: [
      { key: "balance", label: "Current balance (USD)", type: "number", default: 10000, min: 0, step: 100, inputMode: "numeric" },
      { key: "apr", label: "APR (%)", type: "number", default: 18, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "payment", label: "Monthly payment (USD)", type: "number", default: 400, min: 1, step: 10, inputMode: "numeric" },
      { key: "extra", label: "Extra payment per month (USD)", type: "number", default: 0, min: 0, step: 10, inputMode: "numeric" },
    ],
    compute: (v) => {
      const balance = Number(v.balance) || 0;
      const apr = Number(v.apr) || 0;
      const payment = Number(v.payment) || 0;
      const extra = Number(v.extra) || 0;
      const r = debtPayoff(balance, apr, payment, extra);
      const base = debtPayoff(balance, apr, payment, 0);
      const fmt = (m: number) => `${m} months (${Math.floor(m / 12)}y ${m % 12}m)`;
      return [
        { label: "Time to payoff", value: fmt(r.months), highlight: true },
        moneyRow("Total interest", r.totalInterest),
        moneyRow("Total paid", r.totalPaid),
        moneyRow("Interest saved with extra", Math.max(0, base.totalInterest - r.totalInterest)),
        { label: "Months saved", value: String(Math.max(0, base.months - r.months)) },
      ];
    },
    note: "Assumes consistent payments and a fixed APR.",
    faq: [
      { q: "Should I pay off debt or invest?", a: "As a rule of thumb, pay off debt above ~7-8% APR before investing, since guaranteed debt interest savings usually beat expected market returns after taxes." },
      { q: "How does extra payment help?", a: "Every extra dollar goes straight to principal, skipping interest. Even $50/month can shave years off a high-APR balance." },
      { q: "Snowball or avalanche method?", a: "Avalanche (highest APR first) saves the most interest. Snowball (smallest balance first, the Dave Ramsey approach) builds momentum. Both beat minimum payments — pick the one you'll stick with." },
      { q: "What is my payoff amount vs my balance?", a: "Your payoff amount is the balance plus interest accrued up to the payoff date, plus any fees — usually slightly higher than the statement balance. Ask your lender for a 10-day payoff quote (interest accrues daily) and pay before the quote expires to avoid extra interest." },
    ],
    related: ["mortgage-calculator", "auto-loan-calculator", "dti-calculator"],
  },
  {
    slug: "dti-calculator",
    title: "Debt-to-Income Ratio Calculator 2026 | US Money HQ",
    shortTitle: "DTI Ratio Calculator",
    description: "Free US debt-to-income (DTI) calculator: see your front-end and back-end ratios and whether you qualify for a mortgage. 28/36 rule explained.",
    h1: "Debt-to-Income Ratio Calculator",
    sub: "Check your front-end and back-end DTI — the two numbers lenders use to approve mortgages.",
    fields: [
      { key: "income", label: "Monthly gross income (USD)", type: "number", default: 8000, min: 0, step: 100, inputMode: "numeric" },
      { key: "housing", label: "Monthly housing payment (USD)", type: "number", default: 1800, min: 0, step: 50, inputMode: "numeric" },
      { key: "other", label: "Other monthly debt (USD)", type: "number", default: 700, min: 0, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const income = Number(v.income) || 0;
      const housing = Number(v.housing) || 0;
      const other = Number(v.other) || 0;
      const r = dti(income, housing, other);
      const verdict = r.backRatio <= 43 ? "Likely ✓" : r.backRatio <= 50 ? "Borderline" : "Unlikely ✗";
      return [
        { label: "Back-end DTI", value: `${r.backRatio}%`, highlight: true },
        { label: "Front-end DTI", value: `${r.frontRatio}%` },
        { label: "Mortgage qualification", value: verdict },
      ];
    },
    note: "Lenders prefer back-end DTI at or below 43% (28/36 guideline).",
    faq: [
      { q: "What is a good DTI ratio?", a: "Conventional loans generally want a back-end DTI under 43%; FHA loans allow up to 50% in some cases. Lower DTI also means better interest rates." },
      { q: "How can I lower my DTI?", a: "Pay down credit card balances, extend loan terms to lower monthly payments, or increase income. Even a small balance payoff can push you under the threshold." },
      { q: "Do credit card payments count in DTI?", a: "Yes — lenders include the minimum monthly payment on every open card, even at a $0 balance. Cards with large balances can push your DTI over the limit even with a solid income." },
      { q: "How much house can I afford at a 36% DTI?", a: "Multiply gross monthly income by 0.36, then subtract your other debt payments. On $8,000 a month with $700 of other debt, that caps housing at $2,180 — which supports roughly $345,000 of loan at 6.5% over 30 years. Property tax and insurance normally have to fit inside that same $2,180, so the loan you actually qualify for is usually lower." },
      { q: "Do lenders use gross income or take-home pay for DTI?", a: "Gross income — the amount before taxes and payroll deductions. A ratio you work out from your net paycheck will look far worse than the one a lender calculates, because the lender starts from the larger pre-tax figure." },
    ],
    related: ["mortgage-calculator", "heloc-calculator", "debt-payoff-calculator"],
  },
  {
    slug: "pmi-calculator",
    title: "PMI Calculator 2026 — Private Mortgage Insurance Cost | US Money HQ",
    shortTitle: "PMI Calculator",
    description: "Free US PMI calculator: estimate your private mortgage insurance cost, when it cancels, and total PMI paid on a home loan.",
    h1: "PMI Calculator",
    sub: "Estimate private mortgage insurance — what you pay with a down payment under 20%.",
    fields: [
      { key: "price", label: "Home price (USD)", type: "number", default: 400000, min: 10000, step: 1000, inputMode: "numeric" },
      { key: "down", label: "Down payment (%)", type: "number", default: 10, min: 0, max: 100, step: 0.5, inputMode: "decimal" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 6.5, min: 0, step: 0.01, inputMode: "decimal" },
      {
        key: "years",
        label: "Loan term (years)",
        type: "select",
        default: 30,
        options: [
          { value: 15, label: "15 years" },
          { value: 20, label: "20 years" },
          { value: 30, label: "30 years" },
        ],
      },
    ],
    compute: (v) => {
      const price = Number(v.price) || 0;
      const down = Number(v.down) || 0;
      const rate = Number(v.rate) || 0;
      const years = Number(v.years) || 30;
      const r = pmiCalculator(price, down, rate, years);
      const rows: ResultRow[] = [
        moneyRow("Loan amount", r.loanAmount),
        { label: "Monthly PMI", value: r.hasPMI ? money(r.pmiMonthly) : "$0 — no PMI", highlight: true },
        moneyRow("Base payment (P&I)", r.basePayment),
      ];
      if (r.hasPMI && r.monthsUntilCancel != null) {
        rows.push({ label: "PMI cancels at month", value: String(r.monthsUntilCancel) });
        rows.push(moneyRow("Total PMI paid", r.totalPMI));
      }
      return rows;
    },
    note: "Uses a 0.5% annual PMI rate (typical range 0.3-1.0%).",
    faq: [
      { q: "Is PMI worth avoiding?", a: "With 20% down you skip PMI entirely, but you also delay buying. Compare the PMI cost against rent and expected home appreciation — sometimes paying PMI for a few years is the better financial move." },
      { q: "How is PMI calculated?", a: "PMI is quoted as an annual percentage of the original loan amount and billed monthly. This calculator uses 0.5% a year, so a $360,000 loan costs $1,800 a year, or $150 a month. Real quotes run from about 0.3% to 1.0% a year, and a larger down payment or a stronger credit score lowers the rate." },
      { q: "Is FHA mortgage insurance the same as PMI?", a: "No. Conventional loans carry PMI, which ends by law at 78% loan-to-value and can be cancelled on request at 80%. FHA loans charge MIP instead: a 1.75% upfront premium plus roughly 0.55% a year, and when the down payment is under 10% the annual MIP generally lasts for the life of the loan. Use this calculator for conventional PMI; an FHA loan needs its own MIP figures." },
      { q: "Can I remove PMI early?", a: "Yes — on a conventional loan, request cancellation once you reach 80% LTV based on current home value (appraisal may be required)." },
    ],
    related: ["mortgage-calculator", "heloc-calculator", "dti-calculator"],
  },
  {
    slug: "heloc-calculator",
    title: "HELOC Calculator 2026 — Home Equity Line of Credit Payments | US Money HQ",
    shortTitle: "HELOC Calculator",
    description: "Free US HELOC calculator: estimate your monthly home equity line of credit payment, interest-only vs amortized, available equity, and what extra payments save.",
    h1: "HELOC Calculator",
    sub: "Estimate your home equity line of credit payment and how much equity you can tap.",
    fields: [
      { key: "homeValue", label: "Home value (USD)", type: "number", default: 500000, min: 10000, step: 1000, inputMode: "numeric" },
      { key: "mortgage", label: "Outstanding mortgage (USD)", type: "number", default: 250000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "drawn", label: "Amount drawn (USD)", type: "number", default: 50000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "rate", label: "HELOC rate (annual %)", type: "number", default: 7.5, min: 0, step: 0.01, inputMode: "decimal" },
      {
        key: "mode",
        label: "Payment mode",
        type: "select",
        default: "io",
        options: [
          { value: "io", label: "Interest-only (draw period)" },
          { value: "am", label: "Amortized (10-year repayment)" },
        ],
      },
    ],
    compute: (v) => {
      const homeValue = Number(v.homeValue) || 0;
      const mortgage = Number(v.mortgage) || 0;
      const drawn = Number(v.drawn) || 0;
      const rate = Number(v.rate) || 0;
      const interestOnly = v.mode !== "am";
      const capacity = helocAvailable(homeValue, mortgage, 85);
      const r = helocPayment(drawn, rate, 120, interestOnly);
      return [
        moneyRow("Home equity", capacity.equity),
        moneyRow("Available at 85% CLTV", capacity.available),
        moneyRow("Monthly payment", r.monthly, true),
        { label: "Mode", value: r.mode === "interest-only" ? "Interest-only" : "Amortized" },
      ];
    },
    note: "Estimate only. Available credit = home value x 85% combined loan-to-value, minus the outstanding mortgage — the cap applies to the property, not to your equity. Rates are variable; actual limits depend on lender CLTV policy.",
    faq: [
      { q: "Interest-only vs amortized HELOC payments", a: "Most HELOCs let you pay interest only during the draw period (typically 10 years), then payments rise in the repayment phase. Amortizing from the start avoids a payment shock later." },
      { q: "How much can I borrow?", a: "A lender sets a maximum combined loan-to-value, and that cap covers the total debt secured by the house — the first mortgage plus the new line. At an 85% cap a $500,000 home supports $425,000 of total debt, so with a $250,000 mortgage the line is $175,000. The cap is applied to the property, not to your equity: 85% of the $250,000 equity would be $212,500, and that overstates what a lender approves. Two lenders an equal distance apart on policy move real money — a 90% cap supports $200,000 on the same house and an 80% cap supports $150,000. If the mortgage already sits above the cap there is no room at all, which is common after a large cash-out refinance or a price fall." },
      { q: "Does paying extra pay off a HELOC faster?", a: "On a $50,000 draw at 7.5% amortised over the 10-year repayment term the scheduled payment is $593.51 and total interest is $21,221.06. Adding $100 a month clears the line in 97 months instead of 120 and cuts interest to $16,667.10, a saving of $4,553.96. At $200 extra it is repaid in 81 months with $13,753.18 of interest, a saving of $7,467.88. During the interest-only phase only the dollars above the interest charge touch principal; once repayment begins every extra dollar is principal." },
      { q: "How much is a HELOC payoff?", a: "A payoff figure is the balance plus interest accrued since the last statement, so it is always slightly above the statement number. On $50,000 at 7.5% interest accrues at $10.27 a day (50000 x 0.075 / 365), so a quote taken 20 days into the cycle is about $50,205.48. Lenders quote the exact per-diem and usually hold it for a set number of days. Most HELOCs are revolving lines with no prepayment penalty, but a closed-end second mortgage can carry one, so check the agreement before sending the money." },
    ],
    related: ["mortgage-calculator", "pmi-calculator", "dti-calculator"],
  },
  {
    slug: "refinance-calculator",
    title: "Refinance Calculator 2026 — Should You Refinance? | US Money HQ",
    shortTitle: "Refinance Calculator",
    description: "Free US refinance calculator: compare your current vs new mortgage payment, monthly savings, break-even point, and total interest saved.",
    h1: "Refinance Calculator",
    sub: "See if refinancing your mortgage is worth it — payment savings, break-even, and interest saved.",
    fields: [
      { key: "balance", label: "Current loan balance (USD)", type: "number", default: 300000, min: 10000, step: 1000, inputMode: "numeric" },
      { key: "currentRate", label: "Current rate (annual %)", type: "number", default: 7.0, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "newRate", label: "New rate (annual %)", type: "number", default: 5.5, min: 0, step: 0.01, inputMode: "decimal" },
      {
        key: "remainingYears",
        label: "Years remaining on loan",
        type: "select",
        default: 25,
        options: [
          { value: 10, label: "10 years" },
          { value: 15, label: "15 years" },
          { value: 20, label: "20 years" },
          { value: 25, label: "25 years" },
          { value: 30, label: "30 years" },
        ],
      },
      { key: "closingCosts", label: "Closing costs (USD)", type: "number", default: 6000, min: 0, step: 500, inputMode: "numeric" },
    ],
    compute: (v) => {
      const balance = Number(v.balance) || 0;
      const cur = Number(v.currentRate) || 0;
      const next = Number(v.newRate) || 0;
      const years = Number(v.remainingYears) || 25;
      const costs = Number(v.closingCosts) || 0;
      const r = refinanceAnalysis(balance, cur, next, years * 12, costs);
      return [
        moneyRow("Current payment", r.currentPayment),
        moneyRow("New payment", r.newPayment, true),
        moneyRow("Monthly savings", r.monthlySavings),
        { label: "Break-even", value: r.breakEvenMonths === Infinity ? "Never" : `${r.breakEvenMonths} months` },
        moneyRow("Total interest saved", r.interestSaved),
      ];
    },
    note: "Estimate only. Assumes same remaining term and ignores taxes/insurance.",
    faq: [
      { q: "When does refinancing make sense?", a: "Typically when you can lower your rate enough to recover closing costs within the time you plan to keep the home — usually a 0.5-1% rate drop or better." },
      { q: "What are typical closing costs?", a: "Lender fees, appraisal, title, and recording fees usually total 2-6% of the loan amount. Include them in your break-even math." },
      { q: "Can I use this calculator for a cash-out refinance?", a: "This calculator models a rate-and-term refinance, where the new loan pays off exactly the old balance — so for a cash-out, add the cash you are taking to the balance field. On the default $300,000 balance at 5.5% over 25 years the payment is $1,842. Taking $50,000 out makes it a $350,000 loan at $2,149 a month, so the extra $307 is the true monthly cost of the cash. Most lenders cap the new loan at 80% of the home's value, which means a $350,000 loan needs an appraisal of at least $437,500." },
    ],
    related: ["mortgage-calculator", "pmi-calculator", "heloc-calculator"],
  },
  {
    slug: "retirement-calculator",
    title: "Retirement Calculator 2026 — Project Your Nest Egg | US Money HQ",
    shortTitle: "Retirement Calculator",
    description: "Free US retirement calculator: project your 401(k)/IRA balance at retirement and the monthly income it can produce. Uses the 4% rule.",
    h1: "Retirement Calculator",
    sub: "Project your savings at retirement and the monthly income your nest egg can support.",
    fields: [
      { key: "currentAge", label: "Current age", type: "number", default: 30, min: 18, max: 80, step: 1, inputMode: "numeric" },
      { key: "retireAge", label: "Retirement age", type: "number", default: 65, min: 40, max: 90, step: 1, inputMode: "numeric" },
      { key: "savings", label: "Current savings (USD)", type: "number", default: 25000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "contribution", label: "Monthly contribution (USD)", type: "number", default: 500, min: 0, step: 50, inputMode: "numeric" },
      { key: "returnPct", label: "Annual return (%)", type: "number", default: 7, min: 0, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const age = Number(v.currentAge) || 30;
      const retire = Number(v.retireAge) || 65;
      const savings = Number(v.savings) || 0;
      const contrib = Number(v.contribution) || 0;
      const ret = Number(v.returnPct) || 0;
      const r = retirementProjection(age, retire, savings, contrib, ret);
      return [
        moneyRow("Balance at retirement", r.balanceAtRetirement, true),
        moneyRow("Monthly income (4% rule)", r.monthlyIncome4pct),
        moneyRow("Total contributions", r.totalContributions),
        moneyRow("Investment growth", r.investmentGrowth),
      ];
    },
    note: "Assumes a constant annual return. Real returns vary year to year.",
    faq: [
      { q: "What is the 4% rule?", a: "A common guideline: withdraw 4% of your nest egg in year one of retirement, adjusting for inflation after. It was designed to make savings last 30 years." },
      { q: "What return should I assume?", a: "Historical US stock market returns average ~7% after inflation, but expect wide swings. Using 5-7% for planning is prudent." },
    ],
    related: ["salary-after-tax-calculator", "paycheck-calculator", "debt-payoff-calculator"],
  },
  {
    slug: "tax-calculator",
    title: "Tax Calculator 2026 — Estimate Your Income Tax | US Money HQ",
    shortTitle: "Tax Calculator",
    description: "Free US income tax calculator: estimate federal, FICA, and state taxes plus your effective tax rate. 2026 brackets, all 50 states.",
    h1: "Tax Calculator",
    sub: "Estimate your total income tax and effective rate for the current tax year.",
    fields: [
      { key: "income", label: "Annual income (USD)", type: "number", default: 80000, min: 0, step: 1000, inputMode: "numeric" },
      {
        key: "state",
        label: "State",
        type: "select",
        default: "CA",
        options: US_STATES.map((s) => ({ value: s, label: s })),
      },
      {
        key: "filing",
        label: "Filing status",
        type: "select",
        default: "single",
        options: [
          { value: "single", label: "Single" },
          { value: "married", label: "Married filing jointly" },
        ],
      },
    ],
    compute: (v) => {
      const income = Number(v.income) || 0;
      const state = String(v.state);
      const filing = v.filing === "married" ? "married" : "single";
      const fed = federalTax(income, filing);
      const f = fica(income, filing);
      const st = stateTax(income, state, filing);
      const total = fed.tax + f.total + st.tax;
      const effective = income > 0 ? (total / income) * 100 : 0;
      return [
        moneyRow("Total tax", total, true),
        moneyRow("Federal income tax", fed.tax),
        moneyRow("Social Security + Medicare", f.total),
        { label: `State tax (${state})`, value: money(st.tax) },
        { label: "Effective tax rate", value: `${effective.toFixed(1)}%` },
      ];
    },
    note: "Estimate only — does not include credits, deductions beyond the standard deduction, or self-employment tax. It also does not model the 2025-2028 OBBBA deductions for overtime, tips, or car loan interest.",
    faq: [
      { q: "What is my effective tax rate?", a: "Your effective rate is total tax divided by gross income. Because of brackets and deductions, it is always lower than your marginal (top-bracket) rate." },
      { q: "Does this include self-employment tax?", a: "No. Self-employed filers pay an extra 15.3% on net earnings (deductible half), which this W-2-style estimate does not include." },
      { q: "Does this include the new overtime, tips, and car loan interest deductions?", a: "No. This calculator estimates tax from gross income and the standard deduction. The One Big Beautiful Bill Act added three temporary deductions for 2025 through 2028 — overtime premium pay up to $12,500 ($25,000 joint), qualified tips up to $25,000, and car loan interest up to $10,000 — each with its own income phase-out. To estimate the benefit, subtract your deductible amount from the taxable income above and multiply by your marginal rate; the savings are typically 12-22% of the deduction, not the whole amount." },
    ],
    related: ["salary-after-tax-calculator", "paycheck-calculator", "retirement-calculator"],
  },
  {
    slug: "credit-card-payoff-calculator",
    title: "Credit Card Payoff Calculator 2026 — Minimum, Fixed & Extra Payments | US Money HQ",
    shortTitle: "Credit Card Payoff Calculator",
    description: "Free US credit card payoff calculator: see how long minimum payments take vs a fixed payment, add an extra monthly payment, and compare the total interest each path costs.",
    h1: "Credit Card Payoff Calculator",
    sub: "See the true cost of minimum payments versus a fixed monthly payment — and what an extra payment each month saves.",
    fields: [
      { key: "balance", label: "Credit card balance (USD)", type: "number", default: 8000, min: 0, step: 100, inputMode: "numeric" },
      { key: "apr", label: "APR (%)", type: "number", default: 22, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "fixedPayment", label: "Your fixed monthly payment (USD)", type: "number", default: 250, min: 1, step: 10, inputMode: "numeric" },
      { key: "extra", label: "Extra payment per month (USD)", type: "number", default: 0, min: 0, step: 10, inputMode: "numeric" },
    ],
    compute: (v) => {
      const balance = Number(v.balance) || 0;
      const apr = Number(v.apr) || 0;
      const fixed = Number(v.fixedPayment) || 0;
      const extra = Number(v.extra) || 0;
      const min = creditCardMinPayment(balance, apr);
      const fix = debtPayoff(balance, apr, fixed, 0);
      // A 2% minimum against a >=24% APR is at or below the monthly interest, so
      // the balance never clears. Reporting "600 months" there would state a
      // payoff date that does not exist (and "interest saved" against a
      // never-ending path is a 50-year accrual, not a saving).
      const minYears = (min.months / 12).toFixed(1);
      const rows: ResultRow[] = [
        {
          label: "Payoff time (minimum)",
          value: min.paidOff
            ? `${min.months} months (${minYears} years)`
            : `Never at the minimum (50 years in, ${money(min.finalBalance)} still owed)`,
          highlight: true,
        },
        moneyRow(
          min.paidOff ? "Interest (minimum path)" : "Interest accrued in 50 years at the minimum",
          min.totalInterest
        ),
        { label: "Payoff time (your payment)", value: `${fix.months} months` },
        moneyRow("Interest (your payment)", fix.totalInterest),
        min.paidOff
          ? moneyRow("Interest saved", Math.max(0, min.totalInterest - fix.totalInterest))
          : moneyRow("Owed after 50 years of minimums", min.finalBalance),
      ];
      if (extra > 0) {
        const withExtra = debtPayoff(balance, apr, fixed, extra);
        rows.push(
          { label: `Payoff time (+${money(extra)}/mo)`, value: `${withExtra.months} months` },
          moneyRow(`Interest (+${money(extra)}/mo)`, withExtra.totalInterest),
          moneyRow("Interest saved by the extra", Math.max(0, fix.totalInterest - withExtra.totalInterest)),
          { label: "Months sooner", value: `${Math.max(0, fix.months - withExtra.months)}` }
        );
      }
      return rows;
    },
    note: "Assumes a 2% minimum (min $25) and the fixed payment held steady. Where the minimum does not cover the interest the balance never clears — raise the payment to make progress. Extra payments go straight to principal and are applied until the balance is zero. Rates and payments can change.",
    faq: [
      { q: "Why do minimum payments take so long?", a: "The minimum mostly covers interest, so the balance shrinks slowly — and above roughly 24% APR a 2% minimum does not even cover the monthly interest, so the balance stops falling and starts growing. Pay more than the minimum: every extra dollar goes straight at the principal." },
      { q: "What is the best payoff strategy?", a: "Pay the highest-APR card first (avalanche) to minimize interest, or the smallest balance first (snowball) for motivation. Either beats the minimum." },
      { q: "How much difference does an extra $100 a month make?", a: "Set the extra-payment field to see it on your own balance. On $8,000 at 22% APR with a $250 payment, the card takes 49 months and costs $4,158 of interest — $11,158 paid in total. Adding $100 a month clears it in 30 months and cuts the interest to $2,463, so the extra saves about $1,695 and 19 months. The extra is applied to principal before the next month's interest is charged, so it also shrinks the interest on every following month." },
    ],
    related: ["debt-payoff-calculator", "auto-loan-calculator", "dti-calculator"],
  },
  {
    slug: "child-support-calculator",
    title: "Child Support Calculator 2026 — Estimate Monthly Support | US Money HQ",
    shortTitle: "Child Support Calculator",
    description: "Free US child support estimator using the percentage-of-income model: 20% of the paying parent's monthly income for one child, 25% for two, 30% for three or more. Not a state guideline figure.",
    h1: "Child Support Calculator",
    sub: "Percentage-of-income estimate from the paying parent's monthly income and the number of children.",
    fields: [
      { key: "ncpIncome", label: "Paying parent's monthly income (USD)", type: "number", default: 5000, min: 0, step: 100, inputMode: "numeric" },
      {
        key: "kids",
        label: "Number of children",
        type: "select",
        default: 2,
        options: [
          { value: 1, label: "1 child" },
          { value: 2, label: "2 children" },
          { value: 3, label: "3 children" },
          { value: 4, label: "4+ children" },
        ],
      },
    ],
    compute: (v) => {
      const ncp = Number(v.ncpIncome) || 0;
      const kids = Number(v.kids) || 1;
      const r = childSupportEstimate(ncp, 0, kids);
      return [
        moneyRow("Estimated monthly support", r.monthly, true),
        { label: "Share of income", value: `${r.pct}%` },
        { label: "Note", value: r.note },
      ];
    },
    note: "This applies a percentage band to one income. Most states instead use an income-shares schedule based on both parents' combined income, which gives a different figure — check your state's official calculator.",
    faq: [
      { q: "How does this calculator estimate child support?", a: "It applies a percentage-of-income band to the paying parent's monthly income: 20% for one child, 25% for two and 30% for three or more. On the $5,000 default with two children that is $1,250.00 a month, and the result moves only when the payer's income or the number of children changes. The other parent's earnings are deliberately not an input, because a percentage band is applied to one income rather than to a combined total." },
      { q: "Why is this different from my state's child support calculator?", a: "Because most states use income shares rather than a percentage band. Under income shares the two incomes are added together, a basic obligation is read from a state schedule for that combined total and the number of children, and the obligation is split in proportion to each parent's share. That makes the result depend on what the other parent earns, on which deductions the state allows, and on the schedule itself — none of which this estimate models. Use it as a planning figure and your state's guideline or agency calculator for the number that governs." },
      { q: "Can support be modified?", a: "Yes — a significant income change or custody change can justify a modification, typically filed through your state's child support agency or court." },
    ],
    related: ["paycheck-calculator", "salary-after-tax-calculator", "dti-calculator"],
  },
  {
    slug: "concrete-calculator",
    title: "Concrete Calculator 2026 — Slab Yardage & Bags | US Money HQ",
    shortTitle: "Concrete Calculator",
    description: "Free concrete calculator: cubic yards for a slab, 60lb/80lb bag counts, and material cost estimate for your project.",
    h1: "Concrete Calculator",
    sub: "Estimate concrete yardage, bag counts, and material cost for a slab.",
    fields: [
      { key: "length", label: "Length (ft)", type: "number", default: 20, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "width", label: "Width (ft)", type: "number", default: 10, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "thickness", label: "Thickness (inches)", type: "number", default: 4, min: 1, max: 24, step: 0.5, inputMode: "decimal" },
      { key: "pricePerYard", label: "Concrete price per cubic yard (USD)", type: "number", default: 150, min: 0, step: 5, inputMode: "numeric" },
    ],
    compute: (v) => {
      const len = Number(v.length) || 0;
      const wid = Number(v.width) || 0;
      const thick = Number(v.thickness) || 0;
      const price = Number(v.pricePerYard) || 0;
      const r = concreteNeeds(len, wid, thick, price);
      return [
        { label: "Cubic yards", value: `${r.cubicYards} yd³`, highlight: true },
        { label: "Cubic feet", value: `${r.cubicFeet} ft³` },
        { label: "60 lb bags", value: String(r.bags60) },
        { label: "80 lb bags", value: String(r.bags80) },
        moneyRow("Material cost (est.)", r.cost),
      ];
    },
    note: "Add 5-10% for waste. Price varies by region and mix. This calculator sizes SLABS (length x width x thickness); for a round column or post hole use the formula in the questions below.",
    faq: [
      { q: "How many bags of concrete do I need?", a: "A 60 lb bag covers about 0.45 cubic feet; an 80 lb bag about 0.6 cubic feet. Divide your total cubic feet by those numbers and round up." },
      { q: "How thick should a slab be?", a: "Patios and walkways: 4 inches. Driveways: 4-6 inches. Heavy structures: 6+ inches with rebar or wire mesh." },
      { q: "How much cement and ballast do I need?", a: "A common mix is 1 part cement to 4-5 parts ballast by volume. For 1 cubic yard of concrete, that's roughly 5-6 bags of 94 lb Portland cement plus 1 ton of ballast. Ready-mix is usually cheaper for pours over half a yard." },
      { q: "How much concrete for a round column or Sonotube?", a: "A round shape is pi x radius squared x height, all in feet, divided by 27 for cubic yards. A 12 inch tube is 1 ft across, so the radius is 0.5 ft: 3.1416 x 0.25 = 0.79 sq ft of area, and at 4 ft tall that is 3.14 cubic feet — 0.12 cubic yards, or seven 60 lb bags (six if you buy 80 lb). Round the bag count up, never down, and add 5-10% for spillage. A 10 inch tube 3 ft tall is 1.64 cu ft, about four 60 lb bags." },
      { q: "How many bags of concrete for fence posts or a deck post hole?", a: "Same cylinder formula: a hole 9 inches across (0.75 ft, radius 0.375 ft) and 3 ft deep holds 3.1416 x 0.1406 x 3 = 1.33 cubic feet — about three 60 lb bags, or three 80 lb bags. A 12 inch hole 3 ft deep is 2.36 cu ft, about six 60 lb bags. Set the post, then pour and tamp; fast-setting mixes go in dry and take water from the ground." },
      { q: "How many bags of concrete are in a cubic yard?", a: "A cubic yard is 27 cubic feet, so it takes 60 bags of 60 lb concrete (60 x 0.45 cu ft) or 45 bags of 80 lb (45 x 0.6 cu ft). Above roughly half a yard, ready-mix delivered by truck is usually cheaper and far less work than mixing 30+ bags by hand." },
    ],
    related: ["mortgage-calculator", "heloc-calculator", "dti-calculator"],
  },
  {
    slug: "tdee-calculator",
    title: "TDEE Calculator 2026 — Maintenance, Cut & Bulk Calories | US Money HQ",
    shortTitle: "TDEE Calculator",
    description: "Free TDEE calculator: estimate your total daily energy expenditure, BMR, and calories for cutting, maintaining, or bulking. Mifflin-St Jeor formula.",
    h1: "TDEE Calculator",
    sub: "Find your maintenance calories and the right intake for cutting or bulking.",
    fields: [
      { key: "age", label: "Age", type: "number", default: 30, min: 15, max: 90, step: 1, inputMode: "numeric" },
      {
        key: "gender",
        label: "Gender",
        type: "select",
        default: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
        ],
      },
      { key: "heightFt", label: "Height (feet)", type: "number", default: 5, min: 3, max: 7, step: 0.1, inputMode: "decimal" },
      { key: "heightIn", label: "Height (inches)", type: "number", default: 10, min: 0, max: 11, step: 1, inputMode: "numeric" },
      { key: "weightLb", label: "Weight (lbs)", type: "number", default: 180, min: 80, max: 600, step: 1, inputMode: "numeric" },
      {
        key: "activity",
        label: "Activity level",
        type: "select",
        default: 1.375,
        options: [
          { value: 1.2, label: "Sedentary (little exercise)" },
          { value: 1.375, label: "Light (1-3 days/week)" },
          { value: 1.55, label: "Moderate (3-5 days/week)" },
          { value: 1.725, label: "Very active (6-7 days/week)" },
          { value: 1.9, label: "Extra active (physical job + training)" },
        ],
      },
    ],
    compute: (v) => {
      const age = Number(v.age) || 30;
      const gender = v.gender === "female" ? "female" : "male";
      const heightCm = (Number(v.heightFt) || 0) * 30.48 + (Number(v.heightIn) || 0) * 2.54;
      const weightKg = (Number(v.weightLb) || 0) * 0.4536;
      const activity = Number(v.activity) || 1.375;
      const r = tdee(age, gender, heightCm, weightKg, activity);
      return [
        { label: "Maintenance (TDEE)", value: `${Math.round(r.tdee)} cal`, highlight: true },
        { label: "BMR", value: `${Math.round(r.bmr)} cal` },
        { label: "Cut (-500)", value: `${Math.round(r.cut)} cal` },
        { label: "Bulk (+300)", value: `${Math.round(r.bulk)} cal` },
      ];
    },
    note: "Estimate only — individual metabolism varies ±10-15%.",
    faq: [
      { q: "What is TDEE?", a: "Total Daily Energy Expenditure: the calories you burn in a day including activity. Eat below it to lose weight, above it to gain." },
      { q: "Which formula is used?", a: "The Mifflin-St Jeor equation, considered the most accurate BMR formula for most adults, multiplied by a standard activity factor." },
      { q: "What's the difference between BMR and TDEE?", a: "BMR is the calories your body burns at complete rest — just keeping you alive. TDEE adds everything else: walking, workouts, digestion. Your BMR is roughly 60-70% of TDEE. This calculator shows both." },
      { q: "How accurate is a TDEE calculator?", a: "Mifflin-St Jeor TDEE estimates are typically within about 10-15% of your true value for most people. The biggest error source is the activity multiplier — 'moderately active' can mean very different things to different people. Track your weight for 2-3 weeks against a fixed intake to calibrate, then adjust by 100-200 calories at a time." },
      { q: "How much protein should I eat?", a: "For muscle building or fat loss, most sports nutrition guidance lands at 0.7-1.0 grams of protein per pound of body weight (1.6-2.2 g per kg). A 180 lb person targeting muscle should aim for roughly 130-180 g of protein per day, spread across 3-4 meals." },
    ],
    related: ["body-fat-calculator", "water-intake-calculator", "sleep-calculator"],
  },
  {
    slug: "water-intake-calculator",
    title: "Water Intake Calculator 2026 — How Much Water to Drink | US Money HQ",
    shortTitle: "Water Intake Calculator",
    description: "Free water intake calculator: how much water you should drink daily based on weight and exercise. Ounces, liters, and cups.",
    h1: "Water Intake Calculator",
    sub: "Daily hydration target based on your body weight and activity.",
    fields: [
      { key: "weightLb", label: "Weight (lbs)", type: "number", default: 180, min: 60, max: 600, step: 1, inputMode: "numeric" },
      { key: "exercise", label: "Exercise per day (minutes)", type: "number", default: 30, min: 0, max: 300, step: 10, inputMode: "numeric" },
    ],
    compute: (v) => {
      const weightKg = (Number(v.weightLb) || 0) * 0.4536;
      const exercise = Number(v.exercise) || 0;
      const r = waterIntake(weightKg, exercise);
      return [
        { label: "Daily target", value: `${Math.round(r.ounces)} oz`, highlight: true },
        { label: "In liters", value: `${r.liters.toFixed(1)} L` },
        { label: "In cups (8 oz)", value: `${Math.round(r.cups)} cups` },
      ];
    },
    note: "Estimate only. Climate, sweat rate, and health conditions change the need.",
    faq: [
      { q: "Is the 8 glasses a day rule accurate?", a: "Not really — needs scale with body weight and activity. A 180 lb active person needs roughly 100+ oz, while a smaller sedentary person needs less." },
      { q: "Does coffee count?", a: "Mostly yes. Caffeinated drinks count toward hydration, though water is still the best choice for most of your intake." },
      { q: "Does creatine mean I need more water?", a: "Yes. Creatine monohydrate pulls water into your muscle cells, so most sports-nutrition guidance recommends adding roughly 16-24 oz (0.5-0.7 L) of extra water per day while supplementing. A 180 lb lifter on creatine should aim near 120 oz daily instead of the standard ~100 oz." },
      { q: "How much water should I drink to lose weight?", a: "Drinking water before meals is linked to modestly lower calorie intake, but hydration alone doesn't cause fat loss. Hit your weight-based target from this calculator first — a 180 lb person needs ~100+ oz with 30 minutes of exercise — and treat water as a support habit, not the diet itself." },
    ],
    related: ["tdee-calculator", "body-fat-calculator", "sleep-calculator"],
  },
  {
    slug: "sleep-calculator",
    title: "Sleep Calculator 2026 — Best Bedtime by Sleep Cycles | US Money HQ",
    shortTitle: "Sleep Calculator",
    description: "Free sleep calculator: the best bedtimes to wake up refreshed, based on 90-minute sleep cycles.",
    h1: "Sleep Calculator",
    sub: "Find the ideal bedtime to complete full sleep cycles before your wake time.",
    fields: [
      { key: "wakeHour", label: "Wake hour", type: "number", default: 6, min: 1, max: 12, step: 1, inputMode: "numeric" },
      { key: "wakeMin", label: "Wake minute", type: "number", default: 30, min: 0, max: 59, step: 5, inputMode: "numeric" },
      {
        key: "amPm",
        label: "AM / PM",
        type: "select",
        default: "am",
        options: [
          { value: "am", label: "AM" },
          { value: "pm", label: "PM" },
        ],
      },
    ],
    compute: (v) => {
      let hour = Number(v.wakeHour) || 6;
      const min = Number(v.wakeMin) || 0;
      const amPm = String(v.amPm);
      if (amPm === "pm" && hour !== 12) hour += 12;
      if (amPm === "am" && hour === 12) hour = 0;
      const cycles = sleepCycles(hour, min);
      return [
        { label: "6 cycles (9h sleep)", value: cycles[0].bedtime, highlight: true },
        { label: "5 cycles (7.5h sleep)", value: cycles[1].bedtime },
        { label: "4 cycles (6h sleep)", value: cycles[2].bedtime },
      ];
    },
    note: "Waking at the end of a 90-min cycle reduces grogginess.",
    faq: [
      { q: "What are sleep cycles?", a: "Sleep runs in ~90-minute cycles through light, deep, and REM stages. Waking mid-cycle causes sleep inertia; waking at cycle end feels natural." },
      { q: "How many cycles do I need?", a: "Most adults need 5-6 full cycles (7.5-9 hours). Four cycles works for some, but most people feel best at 7.5+ hours." },
      { q: "What time should I go to bed?", a: "Count back 5-6 sleep cycles (90 minutes each) from your wake time. Waking at 7:00 AM means bedtime between 10:00 PM and 11:30 PM — this calculator gives you the exact times." },
      { q: "How much sleep do I need by age?", a: "Adults 18-64 need 7-9 hours per night; adults 65+ do well on 7-8. Teens (13-18) need 8-10 hours, school-age kids (6-12) need 9-12, and toddlers need 11-14. If you consistently wake tired on 7 hours, aim for a full extra cycle — this calculator's 5-cycle option is the adult minimum, 6 cycles is the safer target." },
      { q: "How do I calculate how much sleep I got?", a: "Work backward from your wake time using 90-minute cycles. Waking at 6:00 AM after a 10:30 PM bedtime means roughly 7.5 hours (5 cycles). This calculator returns the exact bedtimes for 6, 5, and 4 cycles so you can match your actual sleep window." },
    ],
    related: ["tdee-calculator", "water-intake-calculator", "body-fat-calculator"],
  },
  {
    slug: "body-fat-calculator",
    title: "Body Fat Calculator 2026 — US Navy Method | US Money HQ",
    shortTitle: "Body Fat Calculator",
    description: "Free body fat percentage calculator using the US Navy tape method. Height, waist, neck (and hip for women) measurements.",
    h1: "Body Fat Calculator",
    sub: "Estimate your body fat percentage with simple tape measurements.",
    fields: [
      {
        key: "gender",
        label: "Gender",
        type: "select",
        default: "male",
        options: [
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
        ],
      },
      { key: "heightIn", label: "Height (inches)", type: "number", default: 70, min: 48, max: 90, step: 0.5, inputMode: "decimal" },
      { key: "waistIn", label: "Waist (inches)", type: "number", default: 34, min: 20, max: 80, step: 0.5, inputMode: "decimal" },
      { key: "neckIn", label: "Neck (inches)", type: "number", default: 15, min: 10, max: 30, step: 0.5, inputMode: "decimal" },
      { key: "hipIn", label: "Hip (inches, women only)", type: "number", default: 38, min: 20, max: 80, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const gender = v.gender === "female" ? "female" : "male";
      const toCm = (i: number) => i * 2.54;
      const heightCm = toCm(Number(v.heightIn) || 0);
      const waistCm = toCm(Number(v.waistIn) || 0);
      const neckCm = toCm(Number(v.neckIn) || 0);
      const hipCm = toCm(Number(v.hipIn) || 0);
      const r = bodyFat(gender, heightCm, waistCm, neckCm, hipCm);
      return [
        { label: "Body fat", value: `${r.pct}%`, highlight: true },
        { label: "Category", value: r.category },
      ];
    },
    note: "US Navy method — accurate to ±3-4% for most people.",
    faq: [
      { q: "How accurate is the tape method?", a: "The US Navy formula is within about ±3-4% of hydrostatic weighing for most people when measurements are taken correctly." },
      { q: "What is a healthy body fat range?", a: "Athletes: 14-24% (women) / 6-17% (men). Acceptable: 25-31% (women) / 18-24% (men). Above that is classified as obese." },
      { q: "Navy vs Army body fat method?", a: "The US Navy tape method (used here) measures neck, waist, and hips. The Army method uses height plus neck and waist circumference with age-adjusted tables. Results differ by a few percent — both are within ±3-4% of a DEXA scan." },
    ],
    related: ["tdee-calculator", "water-intake-calculator", "sleep-calculator"],
  },
  {
    slug: "paint-calculator",
    title: "Paint Calculator 2026 — Gallons Needed & Cost | US Money HQ",
    shortTitle: "Paint Calculator",
    description: "Free paint calculator: gallons of paint needed for a room and estimated cost. Accounts for doors, windows, and coats.",
    h1: "Paint Calculator",
    sub: "Estimate how much paint your room needs and what it costs.",
    fields: [
      { key: "length", label: "Room length (ft)", type: "number", default: 14, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "width", label: "Room width (ft)", type: "number", default: 12, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "height", label: "Wall height (ft)", type: "number", default: 8, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "coats", label: "Coats", type: "number", default: 2, min: 1, max: 5, step: 1, inputMode: "numeric" },
      { key: "doors", label: "Doors", type: "number", default: 1, min: 0, max: 10, step: 1, inputMode: "numeric" },
      { key: "windows", label: "Windows", type: "number", default: 2, min: 0, max: 20, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const len = Number(v.length) || 0;
      const wid = Number(v.width) || 0;
      const h = Number(v.height) || 0;
      const coats = Number(v.coats) || 1;
      const doors = Number(v.doors) || 0;
      const windows = Number(v.windows) || 0;
      const r = paintNeeds(len, wid, h, coats, doors, windows, 40);
      return [
        { label: "Paint needed", value: `${r.gallons} gallon${r.gallons === 1 ? "" : "s"}`, highlight: true },
        { label: "Wall area", value: `${Math.round(r.wallArea)} sq ft` },
        { label: "Estimated cost", value: `$${r.cost.toLocaleString("en-US")}` },
      ];
    },
    note: "Assumes ~350 sq ft coverage per gallon. Textured walls use more.",
    faq: [
      { q: "How much area does a gallon cover?", a: "A gallon of interior paint covers roughly 350-400 sq ft per coat on smooth, primed walls." },
      { q: "Why two coats?", a: "Two coats give even color and better durability. Dark colors and dramatic color changes often need three." },
      { q: "Does this include the ceiling?", a: "No — it measures walls only, minus 20 sq ft per door and 15 sq ft per window, which is the 366 sq ft shown above on the defaults of a 14 by 12 ft room with an 8 ft ceiling. The ceiling is the room's length times its width, so those defaults add 168 sq ft. Ceilings normally take the same two coats in the same product, so add the area before dividing: 366 + 168 = 534 sq ft, and 534 x 2 / 350 = 3.05, which rounds up to 4 gallons instead of the 3 the walls alone need. Buy ceiling paint in its own can only if it is a different color or sheen from the walls; otherwise it is one quantity." },
    ],
    related: ["concrete-calculator", "mulch-calculator", "mortgage-calculator"],
  },
  {
    slug: "mulch-calculator",
    title: "Mulch Calculator 2026 — Cubic Yards & Bags | US Money HQ",
    shortTitle: "Mulch Calculator",
    description: "Free mulch calculator: cubic yards of mulch for your beds, bag counts, and estimated cost.",
    h1: "Mulch Calculator",
    sub: "Estimate how much mulch you need and what it costs.",
    fields: [
      { key: "length", label: "Area length (ft)", type: "number", default: 20, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "width", label: "Area width (ft)", type: "number", default: 10, min: 1, step: 0.5, inputMode: "decimal" },
      { key: "depth", label: "Depth (inches)", type: "number", default: 3, min: 1, max: 12, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const len = Number(v.length) || 0;
      const wid = Number(v.width) || 0;
      const depth = Number(v.depth) || 0;
      const r = mulchNeeds(len, wid, depth, 35);
      return [
        { label: "Cubic yards", value: `${r.cubicYards} yd³`, highlight: true },
        { label: "2 cu ft bags", value: String(r.bags) },
        { label: "Estimated cost", value: `$${r.cost.toLocaleString("en-US")}` },
      ];
    },
    note: "Aim for 2-3 inches of mulch. Prices vary by type (wood, rubber, stone). The bag count above assumes 2 cu ft bags — the size most garden centres and Home Depot stock — so adjust with the bag-size answer below if you are buying 1.5 or 3 cu ft bags.",
    faq: [
      { q: "How many bags of mulch do I need?", a: "Divide your cubic feet by the bag size and round up. A 20 ft by 10 ft bed at 3 inches is 50 cubic feet: 25 bags at 2 cu ft, 34 at 1.5 cu ft, or 17 at the larger 3 cu ft size. One cubic yard (27 cu ft) is 14 two-cubic-foot bags, 18 one-and-a-half-cubic-foot bags, or 9 three-cubic-foot bags. Bag sizes differ by brand, so check the label before you load the cart." },
      { q: "Home Depot vs bulk: which is cheaper?", a: "Bags cost roughly 50% more per cubic foot. At about $4 for a 2 cu ft bag you pay $2.00 per cubic foot; bulk mulch at $35 a cubic yard works out to $1.30 per cubic foot — so the 1.85-yard example above is about $65 bulk against $100 in bags. Bags win below roughly half a yard, where delivery fees and a minimum order make bulk pointless, and where you have to carry it yourself." },
      { q: "How deep should mulch be?", a: "2-3 inches is ideal: enough to suppress weeds and retain moisture without suffocating plant roots. Going past 4 inches keeps water from reaching the soil and can sour the root zone." },
      { q: "Bulk vs bagged mulch?", a: "For large areas bulk (by the yard) is cheaper; bags (2 cu ft each) are easier for small beds and DIY transport." },
    ],
    related: ["concrete-calculator", "paint-calculator", "mortgage-calculator"],
  },
  {
    slug: "salary-percentile-calculator",
    title: "Salary Percentile Calculator 2026 — Where Do You Rank? | US Money HQ",
    shortTitle: "Salary Percentile Calculator",
    description: "Free US salary percentile calculator: see what percentile your income ranks among full-time US earners.",
    h1: "Salary Percentile Calculator",
    sub: "See where your income ranks among full-time US earners.",
    fields: [
      { key: "income", label: "Annual income (USD)", type: "number", default: 75000, min: 0, step: 1000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const income = Number(v.income) || 0;
      const r = salaryPercentile(income);
      const ordinal = (n: number) => {
        const s = ["th", "st", "nd", "rd"];
        const v = n % 100;
        return n + (s[(v - 20) % 10] || s[v] || s[0]);
      };
      return [
        { label: "Income percentile", value: ordinal(r.percentile), highlight: true },
        { label: "Note", value: r.note },
      ];
    },
    note: "Estimate for individual full-time earners — household income percentiles differ.",
    faq: [
      { q: "What is the median US salary?", a: "The median individual full-time income is roughly $50-55K. Half of full-time earners make less, half make more." },
      { q: "Individual vs household percentile?", a: "This uses individual earners. Household income percentiles are higher because they combine multiple earners." },
    ],
    related: ["salary-after-tax-calculator", "paycheck-calculator", "retirement-calculator"],
  },
  {
    slug: "home-affordability-calculator",
    title: "Home Affordability Calculator 2026 — How Much House | US Money HQ",
    shortTitle: "Home Affordability Calculator",
    description: "Free home affordability calculator: how much house you can afford based on income, debt, down payment, and the 28/36 rule.",
    h1: "Home Affordability Calculator",
    sub: "How much house can you afford? Uses the lender 28/36 rule.",
    fields: [
      { key: "income", label: "Annual income (USD)", type: "number", default: 120000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "debt", label: "Monthly debt payments (USD)", type: "number", default: 500, min: 0, step: 50, inputMode: "numeric" },
      { key: "down", label: "Down payment (USD)", type: "number", default: 40000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 6.5, min: 0, step: 0.01, inputMode: "decimal" },
      {
        key: "years",
        label: "Loan term (years)",
        type: "select",
        default: 30,
        options: [
          { value: 15, label: "15 years" },
          { value: 30, label: "30 years" },
        ],
      },
    ],
    compute: (v) => {
      const income = Number(v.income) || 0;
      const debt = Number(v.debt) || 0;
      const down = Number(v.down) || 0;
      const rate = Number(v.rate) || 0;
      const years = Number(v.years) || 30;
      const r = homeAffordability(income, debt, down, rate, years);
      return [
        moneyRow("Max home price", Math.max(0, r.maxPrice), true),
        moneyRow("Max loan amount", Math.max(0, r.maxLoan)),
        moneyRow("Est. monthly payment (PITI)", r.monthlyPayment),
        moneyRow("Housing budget (28/36)", r.housingBudget),
      ];
    },
    note: "Assumes 1% property tax + 0.5% insurance. FHA/VA may allow higher ratios.",
    faq: [
      { q: "What is the 28/36 rule?", a: "Lenders typically cap housing costs at 28% of gross income and total debt at 36%. FHA allows up to 31/43 in many cases." },
      { q: "How much house can I afford on $100k salary?", a: "On $100k/year with no other debt and 20% down at a 6.5% rate, the 28% rule puts your max monthly payment around $2,333 — roughly a $370k home. At $150k, that scales to about $555k; at $200k, about $740k. Run your real numbers above — debt, down payment, and rate move the answer a lot." },
      { q: "How much house can I afford with a $20k down payment?", a: "A $20k down payment is 10% on a $200k home or about 6% on a $320k home. Smaller down payments mean PMI and higher monthly costs — run the numbers in this calculator and the PMI calculator together to see the true payment." },
      { q: "Should I use the max price?", a: "Just because you qualify doesn't mean you should buy at the max. Leave room for maintenance, repairs, and lifestyle costs." },
    ],
    related: ["mortgage-calculator", "dti-calculator", "pmi-calculator"],
  },
  {
    slug: "gpa-calculator",
    title: "GPA Calculator 2026 — 4.0 Scale | US Money HQ",
    shortTitle: "GPA Calculator",
    description: "Free GPA calculator: compute your grade point average on the 4.0 scale from course credits and letter grades.",
    h1: "GPA Calculator",
    sub: "Calculate your GPA on the 4.0 scale from credits and letter grades.",
    fields: [
      ...Array.from({ length: 6 }, (_, i) => [
        { key: `c${i + 1}`, label: `Course ${i + 1} credits`, type: "number" as const, default: 3, min: 1, max: 6, step: 1, inputMode: "numeric" as const },
        {
          key: `g${i + 1}`,
          label: `Course ${i + 1} grade`,
          type: "select" as const,
          default: "B",
          options: ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"].map((g) => ({ value: g, label: g })),
        },
      ]).flat() as ToolField[],
    ],
    compute: (v) => {
      const entries: { credits: number; points: number }[] = [];
      for (let i = 1; i <= 6; i++) {
        const credits = Number(v[`c${i}`]) || 0;
        const grade = String(v[`g${i}`] || "F");
        if (credits > 0) entries.push({ credits, points: GRADE_POINTS[grade] ?? 0 });
      }
      const r = gpaCalculate(entries);
      return [
        { label: "GPA", value: r.gpa.toFixed(2), highlight: true },
        { label: "Total credits", value: String(r.totalCredits) },
      ];
    },
    note: "Standard 4.0 scale with +/- grades. Honors/AP weighting not included.",
    faq: [
      { q: "How is GPA calculated?", a: "Multiply each course's credits by its grade points (A=4, B=3, etc.), sum them, and divide by total credits." },
      { q: "Do plus/minus grades count?", a: "Yes — on this scale A- is 3.7, B+ is 3.3, and so on. Some schools don't use +/-; check your institution." },
    ],
    related: ["grade-calculator", "due-date-calculator", "gpa-calculator"],
  },
  {
    slug: "due-date-calculator",
    title: "Due Date Calculator 2026 — How Far Along Am I? | US Money HQ",
    shortTitle: "Due Date Calculator",
    description: "Free pregnancy due date calculator: due date from your last period (Naegele's rule), plus how many weeks pregnant you are and your trimester.",
    h1: "Due Date Calculator",
    sub: "Estimated due date, gestational age, and trimester from your last period.",
    fields: [
      { key: "lmpMonth", label: "Last period — month", type: "number", default: 1, min: 1, max: 12, step: 1, inputMode: "numeric" },
      { key: "lmpDay", label: "Last period — day", type: "number", default: 15, min: 1, max: 31, step: 1, inputMode: "numeric" },
      { key: "lmpYear", label: "Last period — year", type: "number", default: 2026, min: 2020, max: 2030, step: 1, inputMode: "numeric" },
      {
        key: "cycle",
        label: "Cycle length (days)",
        type: "select",
        default: 28,
        options: [21, 24, 26, 28, 30, 32, 35].map((d) => ({ value: d, label: `${d} days` })),
      },
    ],
    compute: (v) => {
      const m = Number(v.lmpMonth) || 1;
      const d = Number(v.lmpDay) || 1;
      const y = Number(v.lmpYear) || 2026;
      const cycle = Number(v.cycle) || 28;
      const r = dueDate(m, d, y, cycle);
      return [
        { label: "Estimated due date", value: r.dueDate, highlight: true },
        { label: "Gestational age", value: `${r.gestationalWeeks} weeks ${r.gestationalDays} days` },
        { label: "Trimester", value: `${r.trimester} trimester` },
      ];
    },
    note: "Naegele's rule assumes a 28-day cycle. Ultrasound dating is more accurate.",
    faq: [
      { q: "How accurate is a due date from LMP?", a: "Within about a week, assuming regular 28-day cycles. A first-trimester ultrasound is the most accurate dating method." },
      { q: "Why adjust for cycle length?", a: "Ovulation shifts with cycle length. Longer cycles push the due date later; this calculator adjusts proportionally." },
      { q: "How many weeks pregnant am I?", a: "The Gestational age row is your answer: it counts weeks and days from the first day of your last period, which is how clinicians date a pregnancy. That is why the count runs about two weeks ahead of conception — on a 28-day cycle ovulation happens around day 14, and pregnancy is measured as 40 weeks (280 days) from the last period, not from fertilization." },
      { q: "How is my due date calculated?", a: "Naegele's rule: take the first day of your last period and add 280 days (40 weeks), then adjust if your cycle is longer or shorter than 28 days. For example, a last period of January 15 with a 28-day cycle gives a due date of October 22." },
    ],
    related: ["grade-calculator", "gpa-calculator", "sleep-calculator"],
  },
  {
    slug: "grade-calculator",
    title: "Final Grade Calculator 2026 — What You Need on the Exam | US Money HQ",
    shortTitle: "Final Grade Calculator",
    description: "Free final grade calculator: the exam score you need to reach your target course grade, based on your current grade and exam weight.",
    h1: "Final Grade Calculator",
    sub: "What score do you need on the final to hit your target grade?",
    fields: [
      { key: "current", label: "Current grade (%)", type: "number", default: 82, min: 0, max: 100, step: 0.5, inputMode: "decimal" },
      { key: "desired", label: "Target grade (%)", type: "number", default: 90, min: 0, max: 100, step: 0.5, inputMode: "decimal" },
      { key: "weight", label: "Final exam weight (%)", type: "number", default: 30, min: 1, max: 100, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const current = Number(v.current) || 0;
      const desired = Number(v.desired) || 0;
      const weight = Number(v.weight) || 0;
      const r = examScoreNeeded(current, desired, weight);
      return [
        { label: "Score needed on final", value: `${r.needed.toFixed(1)}%`, highlight: true },
        { label: "Achievable?", value: r.possible ? "Yes — within range" : "No — even 100% isn't enough" },
      ];
    },
    note: "Assumes your current grade is your average before the final.",
    faq: [
      { q: "How is the needed score calculated?", a: "Desired = current×(1−weight) + exam×weight. Solving for exam gives the score you need." },
      { q: "What if I can't reach my target?", a: "If the needed score is over 100, your target is mathematically out of reach — recalculate with a lower target." },
      { q: "How does this work with points instead of percentages?", a: "Same math, different units: if your course uses points, use your current points and the exam's point value as the weight. A 50-point exam = 50% weight in a 100-point course." },
    ],
    related: ["gpa-calculator", "due-date-calculator", "salary-percentile-calculator"],
  },
  {
    slug: "percentage-calculator",
    title: "Percentage Calculator 2026 — Free Online | US Money HQ",
    shortTitle: "Percentage Calculator",
    description: "Free percentage calculator: what is X% of Y, X is what percent of Y, and percentage change. Instant results, works on any device.",
    h1: "Percentage Calculator",
    sub: "Solve any percentage problem in seconds: X% of Y, X is what % of Y, and % change.",
    fields: [
      {
        key: "mode",
        label: "Calculation type",
        type: "select",
        default: "of",
        options: [
          { value: "of", label: "What is A% of B?" },
          { value: "iswhat", label: "A is what % of B?" },
          { value: "change", label: "% change from A to B" },
        ],
      },
      { key: "a", label: "Value A", type: "number", default: 15, step: 0.01, inputMode: "decimal" },
      { key: "b", label: "Value B", type: "number", default: 200, step: 0.01, inputMode: "decimal" },
    ],
    compute: (v) => {
      const mode = String(v.mode) as "of" | "iswhat" | "change";
      const a = Number(v.a) || 0;
      const b = Number(v.b) || 0;
      const r = percentageCalc(mode, a, b);
      return [
        { label: "Result", value: `${r.value}`, highlight: true },
        { label: "Expression", value: r.label },
      ];
    },
    note: "Simple percent math — no sign-up, no data stored.",
    faq: [
      { q: "How do I calculate X% of Y?", a: "Multiply X by Y and divide by 100. Example: 15% of 200 = (15 × 200) ÷ 100 = 30." },
      { q: "How do I calculate percentage change?", a: "Subtract the old value from the new value, divide by the old value, and multiply by 100." },
    ],
    related: ["tip-calculator", "salary-percentile-calculator", "grade-calculator"],
  },
  {
    slug: "compound-interest-calculator",
    title: "Compound Interest Calculator 2026 — Growth Over Time | US Money HQ",
    shortTitle: "Compound Interest Calculator",
    description: "Free compound interest calculator: project your investment growth with monthly contributions. See interest earned vs contributions.",
    h1: "Compound Interest Calculator",
    sub: "See how your money grows with compound interest and regular contributions.",
    fields: [
      { key: "principal", label: "Initial amount (USD)", type: "number", default: 10000, min: 0, step: 500, inputMode: "numeric" },
      { key: "rate", label: "Annual interest rate (%)", type: "number", default: 7, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "years", label: "Years", type: "number", default: 20, min: 1, max: 60, step: 1, inputMode: "numeric" },
      { key: "compounds", label: "Compounding", type: "select", default: 12, options: [
          { value: 1, label: "Annually" },
          { value: 4, label: "Quarterly" },
          { value: 12, label: "Monthly" },
          { value: 365, label: "Daily" },
        ] },
      { key: "contribution", label: "Monthly contribution (USD)", type: "number", default: 200, min: 0, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const principal = Number(v.principal) || 0;
      const rate = Number(v.rate) || 0;
      const years = Number(v.years) || 0;
      const compounds = Number(v.compounds) || 12;
      const contrib = Number(v.contribution) || 0;
      const r = compoundInterest(principal, rate, years, compounds, contrib);
      return [
        moneyRow("Future value", r.futureValue, true),
        moneyRow("Total contributions", r.totalContributions),
        moneyRow("Interest earned", r.interestEarned),
      ];
    },
    note: "Estimate only — real returns vary year to year.",
    faq: [
      { q: "What is compound interest?", a: "Interest earned on both your original money and previously earned interest. Over decades it produces exponential growth." },
      { q: "How often should interest compound?", a: "More frequent compounding (daily vs yearly) yields slightly more. Monthly is the common assumption for savings and investments." },
      { q: "Is compound interest taxable?", a: "Yes — interest from savings accounts, CDs, and bonds is taxed as ordinary income in the year it's earned, even if reinvested. Tax-advantaged accounts (401k, IRA, 529) defer or avoid that tax." },
    ],
    related: ["retirement-calculator", "cd-calculator", "investment-calculator"],
  },
  {
    slug: "cd-calculator",
    title: "CD Calculator 2026 — Certificate of Deposit Maturity | US Money HQ",
    shortTitle: "CD Calculator",
    description: "Free CD calculator: estimate certificate of deposit maturity value and interest earned by term and APY.",
    h1: "CD Calculator",
    sub: "Estimate your certificate of deposit maturity value.",
    fields: [
      { key: "principal", label: "Deposit amount (USD)", type: "number", default: 25000, min: 0, step: 500, inputMode: "numeric" },
      { key: "apy", label: "APY (%)", type: "number", default: 4.5, min: 0, step: 0.05, inputMode: "decimal" },
      { key: "months", label: "Term (months)", type: "select", default: 12, options: [
          { value: 3, label: "3 months" },
          { value: 6, label: "6 months" },
          { value: 12, label: "12 months" },
          { value: 24, label: "24 months" },
          { value: 60, label: "60 months" },
        ] },
    ],
    compute: (v) => {
      const principal = Number(v.principal) || 0;
      const apy = Number(v.apy) || 0;
      const months = Number(v.months) || 12;
      const r = cdMaturity(principal, apy, months);
      return [
        moneyRow("Maturity value", r.maturity, true),
        moneyRow("Interest earned", r.interest),
      ];
    },
    note: "Assumes the quoted APY is credited in full over the term and no early withdrawal penalty. APY already includes compounding, so a 12-month term grows by exactly the quoted percentage.",
    faq: [
      { q: "What is a CD?", a: "A certificate of deposit locks your money for a fixed term in exchange for a guaranteed interest rate, typically higher than a savings account." },
      { q: "Are CD rates worth it?", a: "CDs offer a guaranteed return with FDIC insurance. Compare APYs across banks — online banks often pay 2-3x branch rates." },
      { q: "What are CD rates in 2026?", a: "Short-term CDs (6-12 months) are tracking the Fed's rate path, generally 3-4% APY in 2026. Longer terms (2-5 years) pay similar or slightly less when the market expects cuts. Always lock the best APY you can find — rates differ by 1%+ between banks." },
      { q: "APY vs interest rate — what's the difference?", a: "APY (annual percentage yield) already includes compounding; the stated interest rate does not. At 4.5% APY, $10,000 earns $450.00 over 12 months — the same as a ~4.41% nominal rate compounded monthly. Always compare APYs when shopping CDs, because APY reflects what you actually earn." },
    ],
    related: ["compound-interest-calculator", "retirement-calculator", "savings-goal-calculator"],
  },
  {
    slug: "overtime-calculator",
    title: "Overtime Calculator 2026 — Time and a Half & Overtime Tax Deduction | US Money HQ",
    shortTitle: "Overtime Calculator",
    description: "Free overtime calculator: time-and-a-half (1.5x) and double-time (2x) pay, plus the 2026 no-tax-on-overtime deduction (IRC 225, up to $12,500) and what it saves you.",
    h1: "Overtime Calculator",
    sub: "Estimate overtime pay at 1.5x and 2x — then see your 2026 overtime tax deduction and what it is worth.",
    fields: [
      { key: "rate", label: "Regular hourly rate (USD)", type: "number", default: 25, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "regularHours", label: "Regular hours", type: "number", default: 40, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "ot1x", label: "Overtime hours (1.5x)", type: "number", default: 5, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "ot2x", label: "Double-time hours (2x)", type: "number", default: 0, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "weeks", label: "Weeks worked per year", type: "number", default: 52, min: 1, max: 52, step: 1, inputMode: "numeric" },
      {
        key: "filing",
        label: "Filing status",
        type: "select",
        default: "single",
        options: [
          { value: "single", label: "Single" },
          { value: "married", label: "Married filing jointly" },
        ],
      },
      { key: "magi", label: "Annual income (modified AGI, for the phase-out)", type: "number", default: 60000, min: 0, step: 1000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const rate = Number(v.rate) || 0;
      const reg = Number(v.regularHours) || 0;
      const ot1 = Number(v.ot1x) || 0;
      const ot2 = Number(v.ot2x) || 0;
      const weeks = Number(v.weeks) || 52;
      const filing = String(v.filing) === "married" ? "married" : "single";
      const magi = Number(v.magi) || 0;
      const r = overtimePay(rate, reg, ot1, ot2);
      // IRC 225 counts the FLSA premium only — 0.5x per overtime hour, not the
      // whole 1.5x check — annualised over the weeks worked.
      const ded = overtimeDeduction(r.premium * weeks, filing, magi);
      const bracket = marginalRate(Math.max(0, magi - STD_DEDUCTION[filing]), filing);
      const rows: ResultRow[] = [
        moneyRow("Regular pay (weekly)", r.regular),
        moneyRow("Overtime pay (weekly)", r.overtime),
        moneyRow("Total pay (weekly)", r.total, true),
        moneyRow("Qualified OT premium / year", ded.premium),
        moneyRow(`${TAX_YEAR} overtime deduction`, ded.deduction),
        moneyRow(`Federal tax saved at ${bracket}%`, (ded.deduction * bracket) / 100),
      ];
      if (ded.reduction > 0) {
        rows.push({ label: "Phase-out reduction", value: money(ded.reduction) });
      }
      return rows;
    },
    note: "FLSA requires 1.5x after 40 hours/week; double-time depends on state/employer. The 2026 overtime deduction (OBBBA / IRC section 225) above uses the FLSA premium only — 0.5x per overtime hour, annualised over the weeks you work — capped at $12,500 ($25,000 joint) and phased out above $150,000 ($300,000 joint) of modified AGI. Federal income tax only; state treatment varies.",
    faq: [
      { q: "When does overtime start?", a: "Under federal law (FLSA), nonexempt employees earn 1.5x for hours over 40 in a workweek. Some states have daily overtime rules." },
      { q: "What is double time?", a: "Some states or contracts pay 2x for certain hours (e.g., over 12 in a day, or working a 7th consecutive day)." },
      { q: "Is overtime taxed at a higher rate?", a: "No — overtime is not taxed at a special higher rate. It is ordinary income taxed at your marginal rate, so heavy overtime can push part of your pay into the next bracket and raise withholding, which is why the net check can look smaller than hours x 1.5 x rate suggests. What changed in 2025 is a new deduction, not a new rate: part of the overtime premium is now subtracted from taxable income. See the two questions below." },
      { q: "Is there really no tax on overtime in 2026?", a: "Partly. The One Big Beautiful Bill Act added IRC section 225, a deduction for qualified overtime compensation of up to $12,500 ($25,000 on a joint return) for tax years 2025 through 2028, available whether or not you itemize. Because it is a deduction and not an exemption, the benefit equals the deductible amount times your marginal rate — about $390 on $3,250 of overtime at a 12% marginal rate, or $715 at 22%, never the full $3,250. Only the FLSA-required premium above your regular rate counts, so at time-and-a-half just the extra 0.5x is deductible, not the whole overtime check. It phases out by $100 for every $1,000 of modified AGI above $150,000 ($300,000 joint) and disappears entirely at $275,000 ($550,000 joint). You must be a non-exempt employee, married filers must file jointly, and the return needs a Social Security number." },
      { q: "How much of my overtime pay is deductible?", a: "Only the premium above your regular rate. At $25 an hour with 5 overtime hours a week, the premium is $12.50 an hour: $62.50 a week, or $3,250 a year — all of it under the $12,500 cap and worth roughly $390 of federal tax at a 12% marginal rate, or $715 at 22%. For those same 5 weekly overtime hours the full annual overtime pay is $9,750, but only the $3,250 premium counts. Reaching the $12,500 cap takes about 1,000 overtime hours a year at $25 an hour (19 a week), 833 hours at $30, or 625 hours at $40." },
      { q: "Do I get the overtime deduction in my paycheck or at tax time?", a: "At tax time. IRC section 225 is a deduction claimed on your return — the 2026 return you file in early 2027 — so your employer's withholding does not change and your weekly or biweekly check looks the same. The benefit arrives as a larger refund or a smaller balance due. If you would rather see the money during the year, you can lower your withholding on Form W-4, but only if you are confident you qualify (non-exempt employee, married filing jointly if married, modified AGI below the phase-out) — otherwise you will owe it back in April." },
    ],
    related: ["paycheck-calculator", "salary-after-tax-calculator", "tax-calculator"],
  },
  {
    slug: "tip-calculator",
    title: "Tip Calculator 2026 — Split the Bill & No Tax on Tips | US Money HQ",
    shortTitle: "Tip Calculator",
    description: "Free tip calculator: tip, total, and per-person split — plus how the 2026 no-tax-on-tips deduction (up to $25,000) works.",
    h1: "Tip Calculator",
    sub: "Tip, total, and per-person share — instant, plus the tipped-worker tax deduction.",
    fields: [
      { key: "bill", label: "Bill amount (USD)", type: "number", default: 85.5, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "tipPct", label: "Tip (%)", type: "number", default: 18, min: 0, max: 100, step: 1, inputMode: "numeric" },
      { key: "split", label: "Split between (people)", type: "number", default: 2, min: 1, max: 20, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const bill = Number(v.bill) || 0;
      const pct = Number(v.tipPct) || 0;
      const split = Number(v.split) || 1;
      const r = tipCalc(bill, pct, split);
      return [
        moneyRow("Tip", r.tip),
        moneyRow("Total", r.total),
        moneyRow("Per person", r.perPerson, true),
      ];
    },
    note: "Standard US tipping is 15-20% for table service. Tipped workers can also deduct up to $25,000 of qualified tips (IRC section 224, 2025-2028).",
    faq: [
      { q: "How much should I tip?", a: "15% for average service, 18-20% for good service in full-service restaurants. Many people tip 20% as the default." },
      { q: "Do I tip on the pre-tax amount?", a: "Etiquette varies, but most people tip on the pre-tax total. Some prefer the after-tax amount — either is acceptable." },
      { q: "Is there really no tax on tips in 2026?", a: "Partly. The One Big Beautiful Bill Act added IRC section 224, a deduction for qualified tips of up to $25,000 for tax years 2025 through 2028. It is a deduction, not an exemption: it reduces taxable income, so $15,000 of qualifying tips is worth roughly $3,300 of tax at a 22% marginal rate — not $15,000. Unlike the overtime deduction the $25,000 cap is flat rather than doubled for a joint return. It phases out by $100 for every $1,000 of modified AGI above $150,000 ($300,000 joint) and disappears entirely at $400,000 ($550,000 joint). Married filers must file jointly and the return needs a Social Security number." },
      { q: "Which tips qualify for the deduction?", a: "Cash tips — including tips added to a card and your share of a tip pool — earned in an occupation that customarily and regularly received tips on or before 31 December 2024. The tips must be reported to your employer on a W-2 or on Form 4137, and tips earned in a specified service trade or business under section 199A(d)(2) do not qualify." },
      { q: "How much in tips do I need to reach the $25,000 cap?", a: "At the calculator's default 18% on an $85.50 bill the tip is $15.39. Serving 5 tables a night, 250 nights a year, that comes to about $19,200 of tips — under the cap. You would need roughly 325 nights at that pace, or more tables per night, to reach $25,000." },
    ],
    related: ["percentage-calculator", "paycheck-calculator", "salary-after-tax-calculator"],
  },
  {
    slug: "student-loan-calculator",
    title: "Student Loan Calculator 2026 — Monthly Payment & Interest | US Money HQ",
    shortTitle: "Student Loan Calculator",
    description: "Free student loan calculator: estimate your monthly payment, total interest, and payoff timeline for federal or private loans.",
    h1: "Student Loan Calculator",
    sub: "Monthly payment, total interest, and payoff for your student loans.",
    fields: [
      { key: "amount", label: "Loan balance (USD)", type: "number", default: 35000, min: 0, step: 500, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 5.5, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "years", label: "Loan term (years)", type: "select", default: 10, options: [{ value: 5, label: "5 years" }, { value: 10, label: "10 years" }, { value: 15, label: "15 years" }, { value: 20, label: "20 years" }] },
    ],
    compute: (v) => {
      const amount = Number(v.amount) || 0;
      const rate = Number(v.rate) || 0;
      const years = Number(v.years) || 10;
      const r = amortizedPayment(amount, rate, years * 12);
      return [moneyRow("Monthly payment", r.payment, true), moneyRow("Total interest", r.totalInterest), moneyRow("Total paid", r.totalPaid)];
    },
    note: "Federal student loans use simple daily interest; private loans may compound. This is an amortized estimate.",
    faq: [
      { q: "Should I refinance my student loans?", a: "Refinancing can lower your rate if your credit is strong, but you lose federal protections like income-driven repayment and forgiveness programs. Compare your options before switching." },
      { q: "How is student loan interest calculated?", a: "Federal loans accrue simple interest daily based on your rate. This calculator estimates an amortized payment schedule, which is close for private loans and helpful for planning either way." },
      { q: "How much do extra payments save on a student loan?", a: "A great deal, because student loan terms are long. On this calculator's default $35,000 at 5.5% over 10 years the payment is $379.84 and total interest is $10,581. Adding $100 a month clears the loan in 89 months (7 years 5 months) and cuts interest to $7,700 — $2,880 saved. Even $50 a month saves $1,672 and finishes 17 months early, and $200 a month saves $4,514 and finishes in 71 months. Always ask your servicer to apply extra amounts to principal rather than advancing your next due date, and if you carry several loans put the extra on the highest-rate one first." },
    ],
    related: ["loan-calculator", "compound-interest-calculator", "savings-goal-calculator"],
  },
  {
    slug: "loan-calculator",
    title: "Loan Calculator 2026 — Payment & Total Cost | US Money HQ",
    shortTitle: "Loan Calculator",
    description: "Free general loan calculator: monthly payment, total interest, and total cost for any amortized loan.",
    h1: "Loan Calculator",
    sub: "Payment and total cost for any amortized loan.",
    fields: [
      { key: "amount", label: "Loan amount (USD)", type: "number", default: 20000, min: 0, step: 500, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 7.5, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "months", label: "Loan term (months)", type: "number", default: 60, min: 1, max: 360, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const amount = Number(v.amount) || 0;
      const rate = Number(v.rate) || 0;
      const months = Number(v.months) || 60;
      const r = amortizedPayment(amount, rate, months);
      return [moneyRow("Monthly payment", r.payment, true), moneyRow("Total interest", r.totalInterest), moneyRow("Total paid", r.totalPaid)];
    },
    note: "Applies the standard amortization formula to any fixed-rate loan.",
    faq: [
      { q: "What is an amortized loan?", a: "An amortized loan is repaid in equal monthly installments that cover both principal and interest. Early payments are mostly interest; later payments are mostly principal." },
      { q: "How does a longer term affect cost?", a: "A longer term lowers your monthly payment but increases total interest — sometimes dramatically. Run the same amount at 36, 60, and 84 months to see the trade-off." },
    ],
    related: ["mortgage-calculator", "auto-loan-calculator", "simple-interest-calculator"],
  },
  {
    slug: "savings-goal-calculator",
    title: "Savings Goal Calculator 2026 — Time to Reach Your Target | US Money HQ",
    shortTitle: "Savings Goal Calculator",
    description: "Free savings goal calculator: how many months to reach your savings target with monthly contributions and interest.",
    h1: "Savings Goal Calculator",
    sub: "Months to your target, with contributions and interest.",
    fields: [
      { key: "goal", label: "Savings goal (USD)", type: "number", default: 10000, min: 1, step: 100, inputMode: "numeric" },
      { key: "current", label: "Current savings (USD)", type: "number", default: 1000, min: 0, step: 100, inputMode: "numeric" },
      { key: "monthly", label: "Monthly contribution (USD)", type: "number", default: 300, min: 0, step: 10, inputMode: "numeric" },
      { key: "rate", label: "Annual return (%)", type: "number", default: 4, min: 0, max: 25, step: 0.1, inputMode: "decimal" },
    ],
    compute: (v) => {
      const goal = Number(v.goal) || 0;
      const current = Number(v.current) || 0;
      const monthly = Number(v.monthly) || 0;
      const rate = Number(v.rate) || 0;
      const r = savingsGoal(goal, current, monthly, rate);
      return [
        { label: "Time to goal", value: r.years > 0 ? r.years + " yrs " + r.remMonths + " mo" : r.months + " months", highlight: true },
        moneyRow("Final balance", r.finalBalance),
        moneyRow("You contribute", r.contributed),
      ];
    },
    note: "Assumes monthly compounding at your annual return rate.",
    faq: [
      { q: "Where should I keep a savings goal?", a: "Short-term goals (under 5 years) belong in a high-yield savings account or CDs. Longer goals can tolerate index funds or target-date funds." },
      { q: "What return rate should I use?", a: "High-yield savings accounts pay roughly 4% in 2026. Index funds historically return 7-10% annually before inflation. Use a conservative number for planning." },
    ],
    related: ["compound-interest-calculator", "cd-calculator", "retirement-calculator"],
  },
  {
    slug: "net-worth-calculator",
    title: "Net Worth Calculator 2026 — Assets Minus Liabilities | US Money HQ",
    shortTitle: "Net Worth Calculator",
    description: "Free net worth calculator: add your assets and liabilities to see your true net worth in seconds.",
    h1: "Net Worth Calculator",
    sub: "Assets minus liabilities — your real financial position.",
    fields: [
      { key: "assets", label: "Total assets (USD)", type: "number", default: 150000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "liabilities", label: "Total liabilities (USD)", type: "number", default: 60000, min: 0, step: 1000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = netWorth(Number(v.assets) || 0, Number(v.liabilities) || 0);
      return [moneyRow("Assets", r.assets), moneyRow("Liabilities", r.liabilities), moneyRow("Net worth", r.netWorth, true)];
    },
    note: "Assets include cash, investments, property, and vehicles. Liabilities include mortgages, loans, and credit card balances.",
    faq: [
      { q: "What counts as an asset?", a: "Anything you own with monetary value: cash, bank accounts, investments, retirement accounts, real estate equity, vehicles, and collectibles." },
      { q: "How often should I track net worth?", a: "Monthly is ideal for spotting trends. It should trend upward over time — if it isn't, your spending or debt is outpacing your savings." },
      { q: "What is the median net worth by age?", a: "The Federal Reserve's 2022 Survey of Consumer Finances (latest available) puts median net worth at about $39,000 under 35, $136,000 at 35-44, $247,000 at 45-54, $365,000 at 55-64, $410,000 at 65-74, and $384,000 at 75+. Medians run far below averages because high-net-worth households skew the mean — judge yourself against the median, not the headline average." },
    ],
    related: ["budget-calculator", "savings-goal-calculator", "retirement-calculator"],
  },
  {
    slug: "hourly-to-salary-calculator",
    title: "Hourly to Salary Calculator 2026 — Annual Pay | US Money HQ",
    shortTitle: "Hourly to Salary Calculator",
    description: "Free hourly to salary calculator: convert your hourly wage to annual, monthly, and weekly pay.",
    h1: "Hourly to Salary Calculator",
    sub: "Your hourly rate, translated to annual pay.",
    fields: [
      { key: "hourly", label: "Hourly rate (USD)", type: "number", default: 22, min: 0, step: 0.25, inputMode: "decimal" },
      { key: "hours", label: "Hours per week", type: "number", default: 40, min: 1, max: 100, step: 1, inputMode: "numeric" },
      { key: "weeks", label: "Weeks worked per year", type: "number", default: 52, min: 1, max: 52, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = hourlyToSalary(Number(v.hourly) || 0, Number(v.hours) || 40, Number(v.weeks) || 52);
      return [moneyRow("Annual salary", r.annual, true), moneyRow("Monthly (gross)", r.monthly), moneyRow("Weekly (gross)", r.weekly)];
    },
    note: "Gross pay before taxes. Use the salary calculator for take-home.",
    faq: [
      { q: "How do I calculate salary from hourly?", a: "Multiply your hourly rate by hours per week, then by weeks per year (usually 52, or 40 if you take 12 weeks unpaid)." },
      { q: "Is overtime included?", a: "No — this assumes straight time. Add overtime separately using the overtime calculator." },
      { q: "Is this before or after taxes?", a: "Gross pay before taxes. For take-home, run the same salary through the salary after tax calculator — federal, FICA, and state deductions typically leave 70-80% of gross, depending on your state." },
      { q: "What is $20 an hour after taxes?", a: "At 40 hours a week, 52 weeks a year, $20/hr is $41,600 gross. Federal income tax on that is $2,812 (after the $16,100 standard deduction) and FICA is $3,182, leaving $35,606 a year — about $2,967 a month — in a state with no income tax (TX, FL, NV, WA, TN, SD, WY, AK, NH). Add a typical state income tax of roughly 5% and you keep about $34,331, or $2,861 a month. Scale the same way for other rates: $22/hr grosses $45,760 and $25/hr grosses $52,000. Run your own state through the salary after tax calculator for the exact number." },
    ],
    related: ["salary-after-tax-calculator", "paycheck-calculator", "overtime-calculator"],
  },
  {
    slug: "gas-cost-calculator",
    title: "Gas Cost Calculator 2026 — Trip Fuel Cost | US Money HQ",
    shortTitle: "Gas Cost Calculator",
    description: "Free gas cost calculator: fuel cost for any trip based on miles, MPG, and gas price.",
    h1: "Gas Cost Calculator",
    sub: "How much your next drive will cost in fuel.",
    fields: [
      { key: "miles", label: "Trip distance (miles)", type: "number", default: 250, min: 0, step: 10, inputMode: "numeric" },
      { key: "mpg", label: "Vehicle MPG", type: "number", default: 28, min: 1, step: 1, inputMode: "numeric" },
      { key: "price", label: "Gas price (per gallon)", type: "number", default: 3.4, min: 0, step: 0.05, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = gasCost(Number(v.miles) || 0, Number(v.mpg) || 1, Number(v.price) || 0);
      return [{ label: "Gallons needed", value: r.gallons.toFixed(2) }, moneyRow("Fuel cost", r.cost, true)];
    },
    note: "MPG = highway/city blend as rated or measured. Real-world MPG is often 10-15% lower.",
    faq: [
      { q: "How do I find my real MPG?", a: "Divide miles driven between fill-ups by gallons pumped. Track 3-4 tanks for an accurate average." },
      { q: "Does driving style affect cost?", a: "Yes — aggressive acceleration, speeding over 60 mph, and idling can reduce fuel economy by 10-30%." },
    ],
    related: ["auto-loan-calculator", "percentage-calculator", "electricity-cost-calculator"],
  },
  {
    slug: "square-footage-calculator",
    title: "Square Footage Calculator 2026 — Room Area | US Money HQ",
    shortTitle: "Square Footage Calculator",
    description: "Free square footage calculator: area of any room or space in square feet and square yards.",
    h1: "Square Footage Calculator",
    sub: "Area in square feet and yards — for flooring, paint, or listing.",
    fields: [
      { key: "length", label: "Length (feet)", type: "number", default: 15, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "width", label: "Width (feet)", type: "number", default: 12, min: 0, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = squareFootage(Number(v.length) || 0, Number(v.width) || 0);
      return [{ label: "Square feet", value: r.squareFeet.toFixed(2), highlight: true }, { label: "Square yards", value: r.squareYards.toFixed(2) }];
    },
    note: "For non-rectangular rooms, split into rectangles and add the results.",
    faq: [
      { q: "How do I measure an irregular room?", a: "Divide the room into rectangles, calculate each, and add them together. For L-shaped rooms, split at the corner." },
      { q: "Square feet vs square yards?", a: "One square yard = 9 square feet. Flooring and carpet are often priced per square yard; most other materials per square foot." },
    ],
    related: ["paint-calculator", "concrete-calculator", "mulch-calculator"],
  },
  {
    slug: "electricity-cost-calculator",
    title: "Electricity Cost Calculator 2026 — Appliance Costs | US Money HQ",
    shortTitle: "Electricity Cost Calculator",
    description: "Free electricity cost calculator: what an appliance costs to run per day or month based on wattage and your rate.",
    h1: "Electricity Cost Calculator",
    sub: "Wattage x hours x your rate = appliance cost.",
    fields: [
      { key: "watts", label: "Appliance wattage", type: "number", default: 1500, min: 1, step: 10, inputMode: "numeric" },
      { key: "hours", label: "Hours used per day", type: "number", default: 4, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "days", label: "Days per month", type: "number", default: 30, min: 1, max: 31, step: 1, inputMode: "numeric" },
      { key: "rate", label: "Electric rate ($/kWh)", type: "number", default: 0.17, min: 0, step: 0.01, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = electricityCost(Number(v.watts) || 0, Number(v.hours) || 0, Number(v.days) || 30, Number(v.rate) || 0);
      return [{ label: "kWh per day", value: r.dailyKwh.toFixed(2) }, { label: "kWh this month", value: r.kwh.toFixed(2) }, moneyRow("Monthly cost", r.cost, true)];
    },
    note: "The average US residential rate is about $0.17/kWh (2026). Check your bill for your exact rate.",
    faq: [
      { q: "How do I find an appliance's wattage?", a: "Check the label or manual — most appliances list watts (e.g., 1,500 for a space heater). If only amps are listed, multiply amps x 120 volts." },
      { q: "Which appliances cost the most?", a: "Heating appliances top the list: space heaters, dryers, water heaters, and ovens. AC costs depend heavily on your climate and thermostat settings." },
    ],
    related: ["gas-cost-calculator", "percentage-calculator", "savings-goal-calculator"],
  },
  {
    slug: "bmi-calculator",
    title: "BMI Calculator 2026 — Body Mass Index | US Money HQ",
    shortTitle: "BMI Calculator",
    description: "Free BMI calculator: your body mass index and weight category from height and weight.",
    h1: "BMI Calculator",
    sub: "Your BMI and weight category, instantly.",
    fields: [
      { key: "weight", label: "Weight (lbs)", type: "number", default: 170, min: 50, step: 1, inputMode: "numeric" },
      { key: "heightFt", label: "Height (feet)", type: "number", default: 5, min: 3, max: 7, step: 1, inputMode: "numeric" },
      { key: "heightIn", label: "Height (inches)", type: "number", default: 9, min: 0, max: 11, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const totalIn = (Number(v.heightFt) || 5) * 12 + (Number(v.heightIn) || 0);
      const r = bmiCalc(Number(v.weight) || 0, totalIn);
      return [{ label: "BMI", value: r.bmi.toFixed(2), highlight: true }, { label: "Category", value: r.category }];
    },
    note: "BMI = 703 x weight(lb) / height(in)^2. A screening tool, not a diagnosis.",
    faq: [
      { q: "Is BMI accurate for athletes?", a: "BMI doesn't distinguish muscle from fat, so very muscular people can show 'overweight' or 'obese' at healthy body-fat levels. Use it as one data point, not the whole picture." },
      { q: "What is a healthy BMI?", a: "18.5-24.9 is the normal range. Below 18.5 is underweight; 25-29.9 overweight; 30+ obese." },
      { q: "Does age affect BMI?", a: "The standard BMI formula uses only height and weight — age and gender are not part of the calculation. Healthy ranges are the same for all adults, though doctors sometimes adjust interpretation for older adults and children." },
    ],
    related: ["body-fat-calculator", "tdee-calculator", "water-intake-calculator"],
  },
  {
    slug: "simple-interest-calculator",
    title: "Simple Interest Calculator 2026 | US Money HQ",
    shortTitle: "Simple Interest Calculator",
    description: "Free simple interest calculator: interest earned or owed with no compounding, for loans and short-term investments.",
    h1: "Simple Interest Calculator",
    sub: "Principal x rate x time — no compounding.",
    fields: [
      { key: "principal", label: "Principal (USD)", type: "number", default: 5000, min: 0, step: 100, inputMode: "numeric" },
      { key: "rate", label: "Annual rate (%)", type: "number", default: 5, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "years", label: "Time (years)", type: "number", default: 3, min: 0, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = simpleInterest(Number(v.principal) || 0, Number(v.rate) || 0, Number(v.years) || 0);
      return [moneyRow("Interest", r.interest), moneyRow("Total", r.total, true)];
    },
    note: "Simple interest is common on short-term loans and some bonds. Most savings accounts compound.",
    faq: [
      { q: "Simple vs compound interest?", a: "Simple interest is calculated only on the principal. Compound interest earns on both principal and accumulated interest — which grows faster over time. See the compound interest calculator for comparison." },
      { q: "Where is simple interest used?", a: "Personal loans, auto loans with simple-interest terms, and many short-term bonds. Your loan documents state which method applies." },
      { q: "How do I calculate simple interest for days or months?", a: "Convert the time to years first: divide days by 365 and months by 12. $10,000 at 5% for 90 days = $10,000 x 0.05 x (90/365) = $123.29. For 6 months: $10,000 x 0.05 x 0.5 = $250. Enter the decimal years (0.5 = six months) in the calculator. Note: some lenders use a 360-day banker's year, which raises the daily interest slightly." },
    ],
    related: ["compound-interest-calculator", "loan-calculator", "cd-calculator"],
  },
  {
    slug: "budget-calculator",
    title: "Budget Calculator 2026 — 50/30/20 Rule | US Money HQ",
    shortTitle: "Budget Calculator",
    description: "Free budget calculator: split your monthly take-home pay into needs, wants, and savings with the 50/30/20 rule.",
    h1: "Budget Calculator",
    sub: "Your take-home pay, split the smart way.",
    fields: [
      { key: "income", label: "Monthly take-home pay (USD)", type: "number", default: 4200, min: 0, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = budgetSplit(Number(v.income) || 0);
      return [moneyRow("Needs (50%)", r.needs, true), moneyRow("Wants (30%)", r.wants), moneyRow("Savings & debt (20%)", r.savings)];
    },
    note: "The 50/30/20 rule is a guideline from Senator Elizabeth Warren's budgeting framework.",
    faq: [
      { q: "What counts as needs vs wants?", a: "Needs are essentials: housing, food, utilities, transport, minimum debt payments. Wants are lifestyle: dining out, subscriptions, travel. Savings includes retirement, emergency fund, and extra debt payoff." },
      { q: "My rent is over 50% of take-home — now what?", a: "The rule is a target, not a law. If needs exceed 50%, reduce wants and savings temporarily — then work on income or housing costs to rebalance." },
      { q: "How much rent can I afford?", a: "With the 50/30/20 rule, rent belongs in the 50% needs bucket along with utilities and groceries. Many landlords use 30% of gross income as the affordability cap — at $60k/year that's $1,500/month." },
      { q: "How much do I need to make?", a: "Work the rule backward: multiply your monthly needs by 2 for take-home income. If rent + utilities + groceries + minimums total $3,000, you need about $6,000/month take-home ($100k+/year gross) to stay at 50/30/20." },
    ],
    related: ["net-worth-calculator", "savings-goal-calculator", "debt-payoff-calculator"],
  },
  {
    slug: "discount-calculator",
    title: "Discount Calculator 2026 — Sale Price & Savings | US Money HQ",
    shortTitle: "Discount Calculator",
    description: "Free discount calculator: final price after a percent-off sale, and exactly how much you save.",
    h1: "Discount Calculator",
    sub: "Percent off, final price, and savings — instantly.",
    fields: [
      { key: "price", label: "Original price (USD)", type: "number", default: 120, min: 0, step: 1, inputMode: "decimal" },
      { key: "pct", label: "Discount (%)", type: "number", default: 25, min: 0, max: 100, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = discountPrice(Number(v.price) || 0, Number(v.pct) || 0);
      return [moneyRow("You save", r.savings), moneyRow("Final price", r.finalPrice, true)];
    },
    note: "Sale math for anything from shopping carts to contractor quotes.",
    faq: [
      { q: "How do I calculate percent off?", a: "Multiply the original price by the discount percentage (as a decimal), then subtract from the original. Example: $120 x 0.25 = $30 off, final price $90." },
      { q: "Do stacked discounts work that way?", a: "No — a '20% off + 10% off' coupon stack applies sequentially, not as 30%. The second discount applies to the already-discounted price." },
      { q: "Is sales tax applied before or after the discount?", a: "Almost always after — tax is charged on the discounted price you actually pay. A $100 item at 25% off with 8% tax: $75 x 1.08 = $81. Charge the price after discount first, then add tax." },
    ],
    related: ["percentage-calculator", "sales-tax-calculator", "tip-calculator"],
  },
  {
    slug: "sales-tax-calculator",
    title: "Sales Tax Calculator 2026 — by State | US Money HQ",
    shortTitle: "Sales Tax Calculator",
    description: "Free sales tax calculator: total price with combined state and local sales tax for any US state.",
    h1: "Sales Tax Calculator",
    sub: "Price plus sales tax — for every state.",
    fields: [
      { key: "price", label: "Item price (USD)", type: "number", default: 499, min: 0, step: 1, inputMode: "decimal" },
      { key: "state", label: "State", type: "select", default: "CA", options: US_STATES.map((s) => ({ value: s, label: s })) },
    ],
    compute: (v) => {
      const price = Number(v.price) || 0;
      const abbr = String(v.state);
      const st = STATES.find((s) => s.abbr === abbr);
      const pct = st ? st.salesTax : 0;
      const r = salesTaxAmount(price, pct);
      return [{ label: "Sales tax rate", value: pct.toFixed(2) + "%" }, moneyRow("Sales tax", r.tax), moneyRow("Total price", r.total, true)];
    },
    note: "Rates are average combined state + local sales tax (2026). Actual rates vary by city and county.",
    faq: [
      { q: "Which states have no sales tax?", a: "Five states have no statewide sales tax: Alaska, Delaware, Montana, New Hampshire, and Oregon. Local taxes may still apply in some areas." },
      { q: "Is online shopping taxed?", a: "Yes — since the Wayfair ruling, most states require online retailers to collect sales tax based on your shipping address, at your local rate." },
    ],
    related: ["discount-calculator", "salary-after-tax-calculator", "percentage-calculator"],
  },
  {
    slug: "inflation-calculator",
    title: "Inflation Calculator 2026 — Purchasing Power | US Money HQ",
    shortTitle: "Inflation Calculator",
    description: "Free inflation calculator: what a dollar amount is worth after years of inflation, and the real loss in purchasing power.",
    h1: "Inflation Calculator",
    sub: "How much your money loses to inflation over time.",
    fields: [
      { key: "amount", label: "Amount (USD)", type: "number", default: 10000, min: 0, step: 100, inputMode: "numeric" },
      { key: "rate", label: "Annual inflation (%)", type: "number", default: 3, min: 0, max: 25, step: 0.1, inputMode: "decimal" },
      { key: "years", label: "Years", type: "number", default: 10, min: 1, max: 50, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = inflationValue(Number(v.amount) || 0, Number(v.rate) || 0, Number(v.years) || 0);
      return [moneyRow("Future value needed", r.futureValue, true), { label: "Purchasing power loss", value: r.lossPct.toFixed(2) + "%" }];
    },
    note: "The Fed targets 2% annual inflation; the long-run US average is about 3%.",
    faq: [
      { q: "How does inflation affect savings?", a: "If your savings earn less than inflation, your purchasing power shrinks. At 3% inflation, $10,000 buys what $7,441 buys today after 10 years." },
      { q: "What causes inflation?", a: "Demand outpacing supply, rising wages and input costs, money supply growth, and supply shocks. The Fed manages it mainly with interest rates." },
    ],
    related: ["compound-interest-calculator", "savings-goal-calculator", "retirement-calculator"],
  },
  {
    slug: "miles-per-gallon-calculator",
    title: "MPG Calculator 2026 — Fuel Economy | US Money HQ",
    shortTitle: "MPG Calculator",
    description: "Free MPG calculator: your real miles per gallon from trip distance and gallons used.",
    h1: "MPG Calculator",
    sub: "Your actual fuel economy, from the pump.",
    fields: [
      { key: "miles", label: "Miles driven", type: "number", default: 320, min: 1, step: 10, inputMode: "numeric" },
      { key: "gallons", label: "Gallons used", type: "number", default: 11.4, min: 0.1, step: 0.1, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = mpgCalc(Number(v.miles) || 0, Number(v.gallons) || 1);
      return [{ label: "Miles per gallon", value: r.mpg.toFixed(1), highlight: true }, { label: "Miles driven", value: r.miles.toFixed(1) }, { label: "Gallons used", value: r.gallons.toFixed(2) }];
    },
    note: "Measure between fill-ups: record miles on the trip odometer and gallons at the pump.",
    faq: [
      { q: "How do I measure my real MPG?", a: "Fill the tank, reset the trip odometer, drive normally, then fill again. Divide miles driven by gallons pumped. Repeat 3-4 tanks for accuracy." },
      { q: "Why is my MPG lower than the sticker?", a: "Sticker estimates come from lab tests. Real-world MPG is typically 10-20% lower due to city driving, traffic, AC use, tire pressure, and driving style." },
      { q: "Do bigger tires change my MPG calculation?", a: "Yes. Larger tires have a bigger rolling circumference, so your odometer undercounts the miles you actually drove — and the MPG you calculate reads lower than reality. If you upsized by 5% in diameter, multiply the odometer miles by about 1.05 before dividing by gallons. Bigger tires also tend to reduce real fuel economy from extra weight and rolling resistance." },
    ],
    related: ["gas-cost-calculator", "auto-loan-calculator", "car-affordability-calculator"],
  },
  {
    slug: "rent-vs-buy-calculator",
    title: "Rent vs Buy Calculator 2026 | US Money HQ",
    shortTitle: "Rent vs Buy Calculator",
    description: "Free rent vs buy calculator: compare the total cost of renting vs buying a home over any number of years.",
    h1: "Rent vs Buy Calculator",
    sub: "Renting or buying — the honest 10-year comparison.",
    fields: [
      { key: "rent", label: "Monthly rent (USD)", type: "number", default: 1800, min: 0, step: 50, inputMode: "numeric" },
      { key: "price", label: "Home price (USD)", type: "number", default: 350000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "down", label: "Down payment (%)", type: "number", default: 20, min: 0, max: 100, step: 0.5, inputMode: "decimal" },
      { key: "rate", label: "Mortgage rate (%)", type: "number", default: 6.5, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "years", label: "Time horizon (years)", type: "number", default: 10, min: 1, max: 30, step: 1, inputMode: "numeric" },
      { key: "rentGrowth", label: "Rent growth (%)", type: "number", default: 3, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "appreciation", label: "Home appreciation (%)", type: "number", default: 3, min: 0, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = rentVsBuy(Number(v.rent) || 0, Number(v.price) || 0, Number(v.down) || 0, Number(v.rate) || 0, Number(v.years) || 10, Number(v.rentGrowth) || 0, Number(v.appreciation) || 0);
      return [
        moneyRow("Buy: monthly cost", r.buyMonthly, true),
        moneyRow("Rent: total paid", r.rentTotal),
        moneyRow("Buy: total cost", r.buyTotal),
        moneyRow("Buy: home value at end", r.homeValue),
      ];
    },
    note: "Buy cost includes mortgage payment, 1% property tax, and 1% maintenance. Renting includes rent growth. Not a substitute for a full financial plan.",
    faq: [
      { q: "Is renting or buying better?", a: "It depends on your time horizon, local prices, and rates. Buying wins when you stay long enough for appreciation and equity to beat transaction costs — often 5-7 years. This calculator shows the raw math for your numbers." },
      { q: "What costs do buyers forget?", a: "Closing costs (2-5% of price), property tax, insurance, maintenance (about 1% of home value per year), HOA fees, and the opportunity cost of the down payment." },
    ],
    related: ["mortgage-calculator", "home-affordability-calculator", "closing-costs-calculator"],
  },
  {
    slug: "401k-calculator",
    title: "401(k) Calculator 2026 — With Employer Match | US Money HQ",
    shortTitle: "401(k) Calculator",
    description: "Free 401(k) calculator: project your balance with contributions and employer match, including match caps.",
    h1: "401(k) Calculator",
    sub: "Your 401(k) with employer match — projected.",
    fields: [
      { key: "current", label: "Current balance (USD)", type: "number", default: 25000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "monthly", label: "Your monthly contribution (USD)", type: "number", default: 500, min: 0, step: 25, inputMode: "numeric" },
      { key: "matchPct", label: "Employer match (%)", type: "number", default: 100, min: 0, max: 100, step: 5, inputMode: "numeric" },
      { key: "capPct", label: "Match cap (% of salary)", type: "number", default: 6, min: 0, max: 20, step: 1, inputMode: "numeric" },
      { key: "salary", label: "Annual salary (USD)", type: "number", default: 85000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "rate", label: "Annual return (%)", type: "number", default: 7, min: 0, max: 25, step: 0.5, inputMode: "decimal" },
      { key: "years", label: "Years to retirement", type: "number", default: 25, min: 1, max: 50, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = retirement401k(Number(v.current) || 0, Number(v.monthly) || 0, Number(v.matchPct) || 0, Number(v.capPct) || 0, Number(v.salary) || 0, Number(v.rate) || 0, Number(v.years) || 25);
      return [moneyRow("Monthly total (incl. match)", r.monthlyTotal), moneyRow("Employer match/mo", r.monthlyMatch), moneyRow("Projected balance", r.balance, true)];
    },
    note: `Assumes monthly compounding. The ${TAX_YEAR} 401(k) contribution limit is $24,500 ($32,500 if 50+).`,
    faq: [
      { q: "Should I max out my employer match first?", a: "Almost always yes — it's an instant 50-100% return on your contribution. Contribute at least enough to capture the full match before other investing." },
      { q: "What return should I assume?", a: "A diversified stock-heavy 401(k) historically returns 7-10% annually. Use 6-7% for a conservative projection." },
      { q: "What happens if I withdraw from my 401(k) early?", a: "Before age 59½ you'll owe ordinary income tax plus a 10% early-withdrawal penalty on most withdrawals. Penalty exceptions include disability, death, unreimbursed medical expenses above 7.5% of your AGI, substantially equal periodic payments (72t), and qualified reservist distributions. When you change jobs, roll the balance into an IRA or your new 401(k) instead of cashing out — a direct rollover avoids the penalty and keeps the money growing tax-deferred." },
    ],
    related: ["retirement-calculator", "compound-interest-calculator", "savings-goal-calculator"],
  },
  {
    slug: "emergency-fund-calculator",
    title: "Emergency Fund Calculator 2026 | US Money HQ",
    shortTitle: "Emergency Fund Calculator",
    description: "Free emergency fund calculator: how much you need saved for 3-12 months of expenses.",
    h1: "Emergency Fund Calculator",
    sub: "Your safety net number, in seconds.",
    fields: [
      { key: "expenses", label: "Monthly expenses (USD)", type: "number", default: 3500, min: 0, step: 50, inputMode: "numeric" },
      { key: "months", label: "Months of coverage", type: "number", default: 6, min: 1, max: 24, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = emergencyFund(Number(v.expenses) || 0, Number(v.months) || 6);
      return [moneyRow("Emergency fund target", r.target, true), { label: "Months covered", value: String(Number(v.months) || 6) }];
    },
    note: "Financial advisors recommend 3-6 months for stable jobs, 6-12 for variable income.",
    faq: [
      { q: "How big should my emergency fund be?", a: "3-6 months of essential expenses is the standard. Freelancers, commission earners, and single-income households should target 6-12 months." },
      { q: "Where should I keep it?", a: "A high-yield savings account — safe, liquid, and earning ~4% in 2026. Don't invest your emergency fund in stocks." },
    ],
    related: ["budget-calculator", "savings-goal-calculator", "net-worth-calculator"],
  },
  {
    slug: "closing-costs-calculator",
    title: "Closing Costs Calculator 2026 | US Money HQ",
    shortTitle: "Closing Costs Calculator",
    description: "Free closing costs calculator: estimate the 2-5% of home price you'll pay at closing, plus total cash needed.",
    h1: "Closing Costs Calculator",
    sub: "What you'll actually pay at the closing table.",
    fields: [
      { key: "price", label: "Home price (USD)", type: "number", default: 350000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "pct", label: "Closing costs (%)", type: "number", default: 3, min: 0.5, max: 10, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = closingCosts(Number(v.price) || 0, Number(v.pct) || 3);
      return [moneyRow("Estimated closing costs", r.costs, true), moneyRow("Price + closing costs", r.totalCash)];
    },
    note: "Closing costs typically run 2-5% of the purchase price: lender fees, title, appraisal, escrow, and recording.",
    faq: [
      { q: "What is included in closing costs?", a: "Loan origination fees, appraisal, title search and insurance, credit report, escrow prepaids, recording fees, and points. Buyers and sellers split different parts." },
      { q: "Can closing costs be negotiated?", a: "Yes — lenders compete on origination fees, and you can ask the seller to cover some costs. Always compare Loan Estimates from 2-3 lenders." },
      { q: "Who pays closing costs, the buyer or the seller?", a: "Both, but on different lines. Buyers normally pay the 2-5% this calculator estimates: lender fees, appraisal, title insurance, and recording. Sellers typically pay the real-estate commission, transfer taxes, and their share of title, which usually totals 6-10% of the sale price once commission is included. In a slower market sellers often agree to cover part of the buyer's costs as a concession." },
    ],
    related: ["mortgage-calculator", "rent-vs-buy-calculator", "home-affordability-calculator"],
  },
  {
    slug: "car-affordability-calculator",
    title: "Car Affordability Calculator 2026 | US Money HQ",
    shortTitle: "Car Affordability Calculator",
    description: "Free car affordability calculator: the max car price you can afford from your monthly payment budget.",
    h1: "Car Affordability Calculator",
    sub: "What car price fits your monthly budget?",
    fields: [
      { key: "payment", label: "Monthly payment budget (USD)", type: "number", default: 450, min: 0, step: 10, inputMode: "numeric" },
      { key: "rate", label: "Loan rate (%)", type: "number", default: 7, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "months", label: "Loan term (months)", type: "select", default: 60, options: [{ value: 36, label: "36 months" }, { value: 48, label: "48 months" }, { value: 60, label: "60 months" }, { value: 72, label: "72 months" }] },
      { key: "down", label: "Down payment (USD)", type: "number", default: 3000, min: 0, step: 500, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = carAffordability(Number(v.payment) || 0, Number(v.rate) || 0, Number(v.months) || 60, Number(v.down) || 0);
      return [moneyRow("Max loan amount", r.loanAmount), moneyRow("Max car price", r.carPrice, true), moneyRow("Total paid (loan only)", r.totalPaid)];
    },
    note: "A common rule: keep total car costs under 15% of monthly take-home pay.",
    faq: [
      { q: "What percentage of income should go to a car?", a: "The 15% rule: total car costs (payment, insurance, fuel, maintenance) under 15% of take-home pay. Many buyers stretch this — the calculator shows what your budget allows." },
      { q: "Is a longer loan term a good idea?", a: "Longer terms lower the payment but add interest and leave you underwater on the loan longer. 60 months is the sweet spot for most buyers; avoid 84-month loans." },
    ],
    related: ["auto-loan-calculator", "gas-cost-calculator", "miles-per-gallon-calculator"],
  },
  {
    slug: "dividend-calculator",
    title: "Dividend Calculator 2026 — Income & Reinvestment | US Money HQ",
    shortTitle: "Dividend Calculator",
    description: "Free dividend calculator: your annual dividend income from a yield, and the power of reinvesting.",
    h1: "Dividend Calculator",
    sub: "Annual income from dividends — reinvested or not.",
    fields: [
      { key: "investment", label: "Investment (USD)", type: "number", default: 50000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "yield", label: "Dividend yield (%)", type: "number", default: 3.5, min: 0, max: 20, step: 0.1, inputMode: "decimal" },
      { key: "years", label: "Years", type: "number", default: 10, min: 1, max: 40, step: 1, inputMode: "numeric" },
      { key: "reinvest", label: "Reinvest dividends", type: "select", default: "yes", options: [{ value: "yes", label: "Yes — DRIP" }, { value: "no", label: "No — take cash" }] },
    ],
    compute: (v) => {
      const r = dividendIncome(Number(v.investment) || 0, Number(v.yield) || 0, Number(v.years) || 10, String(v.reinvest) === "yes");
      return [moneyRow("Annual income", r.annualIncome, true), moneyRow("Monthly income", r.monthlyIncome), moneyRow("Balance after " + (Number(v.years) || 10) + " yrs", r.balanceAfterYears)];
    },
    note: "Assumes the yield stays constant and, with DRIP, dividends buy more shares at the same yield.",
    faq: [
      { q: "What is a good dividend yield?", a: "The S&P 500 average yield is about 1.3-1.5% in 2026. High-yield stocks pay 4-6% but often carry more risk. Yields above 8% deserve extra scrutiny." },
      { q: "Are dividends taxed?", a: "Qualified dividends are taxed at long-term capital gains rates (0/15/20%) depending on income. Non-qualified dividends are taxed as ordinary income." },
      { q: "What is a DRIP and is reinvesting worth it?", a: "A DRIP (dividend reinvestment plan) automatically uses your dividends to buy more shares, so future dividends grow. On $10,000 at 3.5% yield, taking the cash pays $350/year while your balance stays $10,000. Reinvesting at the same yield compounds the balance to about $19,900 after 20 years, with income near $700/year by then. If you don't need the income, reinvesting is almost always the better long-term move." },
    ],
    related: ["compound-interest-calculator", "retirement-calculator", "401k-calculator"],
  },
  {
    slug: "property-tax-calculator",
    title: "Property Tax Calculator 2026 — by State | US Money HQ",
    shortTitle: "Property Tax Calculator",
    description: "Free property tax calculator: annual and monthly property tax for any US state using average effective rates.",
    h1: "Property Tax Calculator",
    sub: "Annual and monthly property tax — by state.",
    fields: [
      { key: "value", label: "Home value (USD)", type: "number", default: 350000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "state", label: "State", type: "select", default: "TX", options: US_STATES.map((s) => ({ value: s, label: s })) },
    ],
    compute: (v) => {
      const value = Number(v.value) || 0;
      const abbr = String(v.state);
      const st = STATES.find((s) => s.abbr === abbr);
      const pct = st ? st.propTaxPct : 1;
      const r = propertyTax(value, pct);
      return [{ label: "Effective rate", value: pct.toFixed(2) + "%" }, moneyRow("Annual property tax", r.annual, true), moneyRow("Monthly (escrow)", r.monthly)];
    },
    note: "Uses average effective property tax rates per state (2026). Actual rates vary by county and exemptions (homestead, senior, veteran).",
    faq: [
      { q: "Which states have the highest property taxes?", a: "New Jersey, Illinois, Connecticut, and New Hampshire have the highest effective rates (2%+). Hawaii, Alabama, and Colorado are among the lowest." },
      { q: "Is property tax paid monthly or yearly?", a: "Most homeowners pay monthly through escrow as part of the mortgage payment; the lender pays the county annually. Without a mortgage, you pay the county directly, usually annually or semi-annually." },
    ],
    related: ["mortgage-calculator", "home-affordability-calculator", "closing-costs-calculator"],
  },
  {
    slug: "capital-gains-calculator",
    title: "Capital Gains Tax Calculator 2026 | US Money HQ",
    shortTitle: "Capital Gains Tax Calculator",
    description: "Free capital gains tax calculator: short-term vs long-term gains tax and your net profit after taxes.",
    h1: "Capital Gains Tax Calculator",
    sub: "Short-term or long-term — what you keep after tax.",
    fields: [
      { key: "gain", label: "Capital gain (USD)", type: "number", default: 20000, min: 0, step: 500, inputMode: "numeric" },
      { key: "income", label: "Other taxable income (USD)", type: "number", default: 60000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "holding", label: "Holding period", type: "select", default: "long", options: [{ value: "long", label: "Long-term (1+ year)" }, { value: "short", label: "Short-term (under 1 year)" }] },
    ],
    compute: (v) => {
      const r = capitalGains(Number(v.gain) || 0, Number(v.income) || 0, String(v.holding) === "short" ? "short" : "long");
      return [moneyRow("Tax on gain", r.tax), { label: "Effective rate", value: r.effectiveRate.toFixed(2) + "%" }, moneyRow("Net after tax", r.net, true)];
    },
    note: "2026 long-term rates: 0% up to $49,450 single, 15% to $545,500, 20% above. Short-term gains are taxed as ordinary income.",
    faq: [
      { q: "What is the 0% capital gains bracket?", a: "For 2026, single filers with taxable income up to $49,450 pay 0% on long-term gains. This can be a powerful tax-planning window for low-income years." },
      { q: "How do I avoid capital gains tax?", a: "Hold assets 1+ years for the lower long-term rates, use tax-advantaged accounts (401k/IRA), and consider tax-loss harvesting — selling losers to offset gains." },
      { q: "Are gains taxed at the state level too?", a: "Yes — most states tax capital gains as ordinary income on top of federal. California and New Jersey tax all gains at your income rate; nine states with no income tax (TX, FL, NV, etc.) don't tax gains at all." },
      { q: "Do I owe capital gains tax when I sell my primary home?", a: "Usually not. Section 121 lets you exclude up to $250,000 of gain if you are single, or $500,000 if you are married filing jointly, when you have owned the home and lived in it as your primary residence for at least two of the five years before the sale. Any gain above the exclusion is taxed at long-term rates as long as you held the home more than a year. This calculator does not apply the exclusion automatically, so subtract it from your gain before entering a number." },
      { q: "How is a rental property taxed when I sell it?", a: "The Section 121 home-sale exclusion does not apply to a pure rental. Depreciation you claimed while renting is recaptured at up to 25%, and the rest of the gain is taxed at 0%, 15%, or 20%. If you moved into the property and lived there for at least two of the five years before selling, the exclusion can cover part of the gain, though periods of rental use after 2009 reduce how much is excluded." },
    ],
    related: ["tax-calculator", "dividend-calculator", "compound-interest-calculator"],
  },
  {
    slug: "salary-to-hourly-calculator",
    title: "Salary to Hourly Calculator 2026 | US Money HQ",
    shortTitle: "Salary to Hourly Calculator",
    description: "Free salary to hourly calculator: what your annual salary equals per hour, week, and month.",
    h1: "Salary to Hourly Calculator",
    sub: "Your annual salary, translated to an hourly rate.",
    fields: [
      { key: "salary", label: "Annual salary (USD)", type: "number", default: 65000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "hours", label: "Hours per week", type: "number", default: 40, min: 1, max: 100, step: 1, inputMode: "numeric" },
      { key: "weeks", label: "Weeks worked per year", type: "number", default: 52, min: 1, max: 52, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = salaryToHourly(Number(v.salary) || 0, Number(v.hours) || 40, Number(v.weeks) || 52);
      return [{ label: "Hourly rate", value: "$" + r.hourly.toFixed(2), highlight: true }, moneyRow("Weekly (gross)", r.weekly), moneyRow("Monthly (gross)", r.monthly)];
    },
    note: "Gross figures before taxes. The $65k salary example at 40h/52w = $31.25/hr.",
    faq: [
      { q: "How do I convert salary to hourly?", a: "Divide annual salary by (hours per week x weeks per year). $65,000 / (40 x 52) = $31.25/hour. Salaried exempt employees often work more than 40 hours, lowering the real hourly rate." },
      { q: "Is salary or hourly better?", a: "Salary offers stability and benefits; hourly offers overtime pay. Compare total compensation — including benefits worth 20-30% of salary — not just the headline number." },
      { q: "Is the hourly rate before or after taxes?", a: "Before taxes. Dividing salary by hours gives a gross rate, so the number you actually receive is lower. Working backwards: to take home $3,000 a month with no state income tax you need roughly $20.24/hour at 40 hours a week. A $25/hour rate grosses $52,000, which nets $43,962 a year ($3,664 a month) after $4,060 of federal tax and $3,978 of FICA. A state income tax pushes the rate you need higher — about $21.07/hour for the same $3,000 in a state that takes roughly 5%." },
    ],
    related: ["hourly-to-salary-calculator", "salary-after-tax-calculator", "overtime-calculator"],
  },
  {
    slug: "amortization-schedule-calculator",
    title: "Amortization Schedule Calculator 2026 — Payment & Interest | US Money HQ",
    shortTitle: "Amortization Schedule Calculator",
    description: "Free amortization schedule calculator: your monthly payment, total interest, and a year-by-year schedule of interest against the balance left.",
    h1: "Amortization Schedule Calculator",
    sub: "Your payment, the total interest, and how the balance actually falls — year by year.",
    fields: [
      { key: "amount", label: "Loan amount (USD)", type: "number", default: 250000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 6.5, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "years", label: "Loan term (years)", type: "select", default: 30, options: [{ value: 10, label: "10 years" }, { value: 15, label: "15 years" }, { value: 20, label: "20 years" }, { value: 30, label: "30 years" }] },
      { key: "extra", label: "Extra monthly payment (USD)", type: "number", default: 0, min: 0, step: 25, inputMode: "numeric" },
      { key: "balloon", label: "Balloon payment at end (USD)", type: "number", default: 0, min: 0, step: 10000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const amount = Number(v.amount) || 0;
      const rate = Number(v.rate) || 0;
      const years = Number(v.years) || 30;
      const extra = Number(v.extra) || 0;
      const balloon = Number(v.balloon) || 0;
      // The page is titled "Amortization Schedule Calculator", so it has to show a
      // schedule — until 2026-11-02 this result panel was a four-row summary and the
      // schedule was the one thing missing. Every row below comes from
      // yearlyAmortization(), so the schedule cannot drift from the summary above it.
      const whole = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
      const scheduleRows = (pay: number, termMonths: number): ResultRow[] =>
        yearlyAmortization(amount, rate, pay, termMonths).map((y) => ({
          label: `Year ${y.year}`,
          value: `${whole(y.interest)} interest · ${whole(y.balance)} left`,
        }));
      if (extra > 0) {
        const r = loanWithExtra(amount, rate, years * 12, extra);
        return [
          moneyRow("Monthly payment (base)", r.payment, true),
          { label: "Payoff time", value: r.years + " yrs " + r.remMonths + " mo" },
          moneyRow("Total interest", r.totalInterest),
          moneyRow("Interest saved", r.interestSaved),
          ...scheduleRows(r.payment + extra, years * 12),
        ];
      }
      const r = amortizationSummary(amount, rate, years, balloon);
      const rows: ResultRow[] = [moneyRow("Monthly payment", r.payment, true)];
      if (balloon > 0) rows.push(moneyRow("Balloon payment (final)", r.balloon));
      rows.push(
        moneyRow("Total interest", r.totalInterest),
        moneyRow("Total paid", r.totalPaid),
        { label: "Payoff", value: r.years + " years (" + r.months + " months)" },
        ...scheduleRows(r.payment, years * 12)
      );
      return rows;
    },
    note: "Standard amortization: equal payments, interest front-loaded. The Year rows show interest paid in that year and the balance still owed at its end, rounded to the dollar. A balloon payment (common on commercial or 5-year loans) lowers the regular payment but leaves a large final lump sum — the schedule keeps the balloon outstanding instead of paying it off.",
    faq: [
      { q: "What is an amortization schedule?", a: "It's the monthly breakdown of principal and interest over a loan's life. Early payments are mostly interest; later payments shift toward principal. The Year rows in the results are that breakdown rolled up: each one is the interest charged in that year and the balance left at its end, so you can see the year principal overtakes interest." },
      { q: "How can I pay less interest?", a: "Shorter terms and extra principal payments slash total interest. Even one extra payment per year can shave years off a 30-year mortgage." },
      { q: "How much does an extra payment save on a 30-year mortgage?", a: "On the default $250,000 at 6.5% over 30 years the payment is $1,580.17 a month and total interest is $318,861.22. Add $100 a month and the loan is done in 25 years 4 months with total interest of $260,001.34 — a saving of $58,859.89. At $200 a month it pays off in 22 years 1 month and saves $97,618.12, and at $500 a month in 16 years 3 months for a saving of $163,515.95. Spread a single extra payment across the year instead ($131.68 a month) and it still finishes in 24 years 2 months and saves $72,713.57. Extra dollars go straight to principal, so each one also ends the interest that would have accrued on it for the rest of the term." },
      { q: "How do I model a balloon payment?", a: "Set the loan term to the date the balloon comes due, and enter the balance still owed at that point in the balloon field. To model a 10-year balloon on a 30-year amortization, drop the term to 10 years and enter $211,940.32 — that is the balance remaining after 120 payments on a $250,000 loan at 6.5%. The tool then keeps the payment at $1,580.17 a month, versus the $2,838.70 a fully amortizing 10-year loan would require. The low payment is not free: over those same 10 years the balloon version costs $151,560.72 of interest against $90,643.93 for the true 10-year loan, and you still owe the $211,940.32 at the end. The same trade-off holds at full term — a $100,000 balloon due after 30 years lowers the payment to $1,489.77 from $1,580.17 but raises total interest from $318,861.22 to $386,316.73." },
    ],
    related: ["mortgage-calculator", "loan-calculator", "simple-interest-calculator"],
  },
  {
    slug: "roi-calculator",
    title: "ROI Calculator 2026 — Return on Investment | US Money HQ",
    shortTitle: "ROI Calculator",
    description: "Free ROI calculator: return on investment and annualized return for any business or investment.",
    h1: "ROI Calculator",
    sub: "ROI and annualized return — instantly.",
    fields: [
      { key: "investment", label: "Amount invested (USD)", type: "number", default: 10000, min: 0, step: 500, inputMode: "numeric" },
      { key: "gain", label: "Total gain / profit (USD)", type: "number", default: 2500, min: 0, step: 100, inputMode: "numeric" },
      { key: "years", label: "Holding period (years)", type: "number", default: 3, min: 1, max: 50, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = roiCalc(Number(v.investment) || 0, Number(v.gain) || 0, Number(v.years) || 1);
      return [{ label: "ROI", value: r.roi.toFixed(2) + "%", highlight: true }, { label: "Annualized return", value: r.annualized.toFixed(2) + "%" }];
    },
    note: "Annualized ROI lets you compare investments held for different lengths of time.",
    faq: [
      { q: "ROI vs annualized ROI?", a: "ROI is total return over the whole period. Annualized ROI is the equivalent yearly return — essential when comparing a 1-year trade to a 5-year holding." },
      { q: "What is a good ROI?", a: "For most investments, 7-10% annualized is a solid long-term target. Businesses often expect higher: 20%+ on marketing spend." },
    ],
    related: ["investment-calculator", "compound-interest-calculator", "dividend-calculator"],
  },
  {
    slug: "markup-calculator",
    title: "Markup Calculator 2026 — Price From Cost | US Money HQ",
    shortTitle: "Markup Calculator",
    description: "Free markup calculator: set your selling price from cost and markup percentage, and see your profit.",
    h1: "Markup Calculator",
    sub: "Cost + markup = price, and your profit.",
    fields: [
      { key: "cost", label: "Cost (USD)", type: "number", default: 50, min: 0, step: 1, inputMode: "decimal" },
      { key: "markup", label: "Markup (%)", type: "number", default: 40, min: 0, max: 1000, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = markupCalc(Number(v.cost) || 0, Number(v.markup) || 0);
      return [moneyRow("Profit", r.profit), moneyRow("Selling price", r.price, true)];
    },
    note: "Markup % is on cost. Margin % is on price — see the margin calculator for that view.",
    faq: [
      { q: "Markup vs margin — what's the difference?", a: "Markup is profit divided by cost. Margin is profit divided by price. A 50% markup equals a 33% margin — they sound similar but are very different numbers." },
      { q: "What's a typical retail markup?", a: "Apparel often runs 50-100% markup, groceries 10-20%, electronics 10-30%. Service businesses commonly target 100%+ on labor." },
    ],
    related: ["margin-calculator", "percentage-calculator", "discount-calculator"],
  },
  {
    slug: "margin-calculator",
    title: "Margin Calculator 2026 — Price From Margin | US Money HQ",
    shortTitle: "Margin Calculator",
    description: "Free margin calculator: set your selling price from a target profit margin and see your profit per unit.",
    h1: "Margin Calculator",
    sub: "Price for your target margin — and the profit.",
    fields: [
      { key: "cost", label: "Cost (USD)", type: "number", default: 50, min: 0, step: 1, inputMode: "decimal" },
      { key: "margin", label: "Target margin (%)", type: "number", default: 33, min: 0, max: 95, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = marginCalc(Number(v.cost) || 0, Number(v.margin) || 0);
      return [moneyRow("Selling price", r.price, true), moneyRow("Profit", r.profit)];
    },
    note: "Margin % is profit as a share of price, not cost.",
    faq: [
      { q: "How do I price for a 33% margin?", a: "Divide cost by (1 - 0.33). A $50 item needs a $74.63 price for 33% margin. The profit ($24.63) is one-third of the price." },
      { q: "What margin should a small business target?", a: "20-40% gross margin is common across industries; SaaS runs 70-90%. Know your overhead to find the margin that keeps you profitable." },
    ],
    related: ["markup-calculator", "percentage-calculator", "roi-calculator"],
  },
  {
    slug: "529-calculator",
    title: "529 College Savings Calculator 2026 | US Money HQ",
    shortTitle: "529 Calculator",
    description: "Free 529 calculator: project your college savings balance and see the shortfall vs target college costs.",
    h1: "529 College Savings Calculator",
    sub: "Your college fund, projected against the cost.",
    fields: [
      { key: "current", label: "Current 529 balance (USD)", type: "number", default: 10000, min: 0, step: 500, inputMode: "numeric" },
      { key: "monthly", label: "Monthly contribution (USD)", type: "number", default: 250, min: 0, step: 10, inputMode: "numeric" },
      { key: "rate", label: "Expected annual return (%)", type: "number", default: 6, min: 0, max: 25, step: 0.5, inputMode: "decimal" },
      { key: "years", label: "Years until college", type: "number", default: 10, min: 1, max: 25, step: 1, inputMode: "numeric" },
      { key: "cost", label: "Estimated college cost (USD)", type: "number", default: 120000, min: 0, step: 5000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = college529(Number(v.current) || 0, Number(v.monthly) || 0, Number(v.rate) || 0, Number(v.years) || 10, Number(v.cost) || 0);
      return [moneyRow("Projected balance", r.balance, true), moneyRow("Estimated cost", r.cost), moneyRow("Shortfall (if any)", r.shortfall)];
    },
    note: "Average 4-year public college cost is roughly $110k-$130k today (tuition, room, board). Private schools run higher.",
    faq: [
      { q: "Is a 529 worth it?", a: "Earnings grow tax-free and withdrawals for qualified education expenses are tax-free — plus many states offer a tax deduction on contributions. It's the best college savings vehicle for most families." },
      { q: "What return should I assume?", a: "Age-based 529 portfolios blend stocks and bonds. Expect 5-7% for long horizons, less as the child nears college." },
      { q: "Does my state give a 529 tax deduction?", a: "Most states offer a state income tax deduction or credit for 529 contributions — 30+ states do, with limits usually between $5k-$20k per year per beneficiary. A few (like California and New Jersey) don't, but you can still use any state's plan." },
    ],
    related: ["savings-goal-calculator", "compound-interest-calculator", "net-worth-calculator"],
  },
  {
    slug: "home-equity-calculator",
    title: "Home Equity Calculator 2026 — Equity & LTV | US Money HQ",
    shortTitle: "Home Equity Calculator",
    description: "Free home equity calculator: your equity and loan-to-value ratio, plus how equity grows over time — the numbers behind HELOCs and refinancing.",
    h1: "Home Equity Calculator",
    sub: "Equity and LTV — the numbers lenders use.",
    fields: [
      { key: "value", label: "Home value (USD)", type: "number", default: 400000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "balance", label: "Mortgage balance (USD)", type: "number", default: 280000, min: 0, step: 5000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = homeEquity(Number(v.value) || 0, Number(v.balance) || 0);
      return [moneyRow("Home equity", r.equity, true), { label: "Loan-to-value (LTV)", value: r.ltv.toFixed(1) + "%" }];
    },
    note: "Lenders typically require LTV below 80% for HELOCs and cash-out refinances.",
    faq: [
      { q: "How much equity can I borrow against?", a: "Most lenders cap your combined loan-to-value at 80-85%, meaning you keep 15-20% equity in the home. On a $400k home with a $280k mortgage, you could borrow roughly $40k-$60k more." },
      { q: "HELOC vs cash-out refinance?", a: "A HELOC is a revolving line with variable rates and no upfront cash. A cash-out refi replaces your mortgage at a new fixed rate. HELOCs win for flexibility; refis win if your current rate is high." },
      { q: "How does home equity grow over time?", a: "Two forces, in very unequal proportions. On a $400,000 home with a $280,000 mortgage at 6.5% over 30 years the payment is $1,769.79, and after five years the balance is down to $262,110.74 — a principal reduction of $17,889.26. If the home also appreciates 3% a year it is worth $463,709.63 by then, so equity rises from $120,000 to $201,598.89. Of that $81,598.89 gain only 21.9% came from paying down the loan and 78.1% from appreciation. Ten years in, the same 3% assumption gives $300,193.40 of equity. Appreciation is an assumption, not a forecast: with values flat the five-year figure is $137,889.26." },
      { q: "When does loan-to-value fall below 80%?", a: "It depends more on the market than on the payment. A 10% down buyer on that $400,000 home starts at 90% LTV with a $360,000 balance and a $2,275.44 payment. With values flat the loan drops below 80% at month 95 — seven years and 11 months — on a $319,707.73 balance. Add 3% a year of appreciation and the same threshold arrives at month 34, two years and 10 months. The 80% line matters because it is the usual ceiling for a HELOC or a cash-out refinance without mortgage insurance." },
    ],
    related: ["heloc-calculator", "mortgage-calculator", "refinance-calculator"],
  },
  {
    slug: "tax-bracket-calculator",
    title: "Tax Bracket Calculator 2026 — Marginal & Effective | US Money HQ",
    shortTitle: "Tax Bracket Calculator",
    description: "Free tax bracket calculator: your marginal bracket, effective tax rate, and total federal income tax.",
    h1: "Tax Bracket Calculator",
    sub: "Which bracket you're in — and your real effective rate.",
    fields: [
      { key: "income", label: "Annual gross income (USD)", type: "number", default: 85000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "filing", label: "Filing status", type: "select", default: "single", options: [{ value: "single", label: "Single" }, { value: "married", label: "Married filing jointly" }] },
    ],
    compute: (v) => {
      const r = taxBracketCalc(Number(v.income) || 0, String(v.filing) === "married" ? "married" : "single");
      return [moneyRow("Total federal tax", r.tax, true), { label: "Marginal bracket", value: r.marginal + "%" }, { label: "Effective rate", value: r.effective.toFixed(2) + "%" }, moneyRow("Taxable after std. deduction", r.taxable)];
    },
    note: "2026 federal brackets, single and married. Enter gross income — the standard deduction ($16,100 single / $32,200 joint) is subtracted before the brackets apply, so entering an already-taxable figure subtracts it twice. Marginal ≠ effective — only income above each threshold is taxed at the higher rate.",
    faq: [
      { q: "What's the difference between marginal and effective rate?", a: "Marginal is the rate on your LAST dollar (e.g., 22%). Effective is total tax divided by total income — usually much lower, because lower brackets are taxed at lower rates." },
      { q: "Will a raise push me into a higher bracket and cost me money?", a: "No — brackets are marginal. Only the portion above the threshold is taxed higher. A raise always increases take-home, never decreases it." },
      { q: "Does the standard deduction change which bracket I'm in?", a: "Yes, and it is where most people misread their bracket. The bands apply to income after the standard deduction, so taxable income sets the bracket, not salary. At $110,000 of gross income a single filer's taxable income is $93,900, which sits inside the 22% band, and the federal tax is $15,370 — 13.97% of gross. Reading the bracket straight off the $110,000 salary would put the same person in the 24% band and overstate what they owe. That is also why this calculator asks for gross income: enter your taxable income instead and the deduction is subtracted a second time, which understates the tax." },
    ],
    related: ["tax-calculator", "salary-after-tax-calculator", "capital-gains-calculator"],
  },
  {
    slug: "investment-calculator",
    title: "Investment Calculator 2026 — Growth Projection | US Money HQ",
    shortTitle: "Investment Calculator",
    description: "Free investment calculator: project your portfolio's future value with monthly contributions and compound growth.",
    h1: "Investment Calculator",
    sub: "What your investments could be worth — projected.",
    fields: [
      { key: "initial", label: "Initial investment (USD)", type: "number", default: 10000, min: 0, step: 500, inputMode: "numeric" },
      { key: "monthly", label: "Monthly contribution (USD)", type: "number", default: 300, min: 0, step: 25, inputMode: "numeric" },
      { key: "rate", label: "Expected annual return (%)", type: "number", default: 7, min: 0, max: 30, step: 0.5, inputMode: "decimal" },
      { key: "years", label: "Years", type: "number", default: 20, min: 1, max: 50, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = investmentReturn(Number(v.initial) || 0, Number(v.monthly) || 0, Number(v.rate) || 0, Number(v.years) || 20);
      return [moneyRow("Projected value", r.balance, true), moneyRow("You invested", r.invested), moneyRow("Growth", r.growth)];
    },
    note: "Assumes monthly compounding at a constant return. The S&P 500 has averaged about 10% historically (7% after inflation).",
    faq: [
      { q: "What return should I use?", a: "For a diversified stock portfolio, 7% is a common conservative real return (after inflation). Use 4-5% for bond-heavy portfolios and 10% for optimistic stock-only cases." },
      { q: "Why does time matter so much?", a: "Compound growth is exponential. $300/month at 7% grows to ~$158k in 20 years but ~$365k in 30 — the last decade does more than all the earlier ones combined." },
      { q: "What if I increase my contributions over time?", a: "Raising contributions with your income accelerates growth dramatically. If $300/month grows to ~$158k in 20 years at 7%, increasing by just $25/month every year reaches roughly $215k — an extra $57k from gradual raises." },
    ],
    related: ["compound-interest-calculator", "retirement-calculator", "401k-calculator"],
  },
  {
    slug: "rule-of-72-calculator",
    title: "Rule of 72 Calculator 2026 — Years to Double | US Money HQ",
    shortTitle: "Rule of 72 Calculator",
    description: "Free Rule of 72 calculator: how many years it takes your money to double at any annual return rate.",
    h1: "Rule of 72 Calculator",
    sub: "Years to double your money — instantly.",
    fields: [
      { key: "rate", label: "Annual return (%)", type: "number", default: 7, min: 0.1, max: 30, step: 0.1, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = ruleOf72(Number(v.rate) || 7);
      return [{ label: "Years to double", value: r.years.toFixed(1), highlight: true }];
    },
    note: "72 ÷ rate = years to double. It's an approximation — accurate within a year for rates of 6-10%.",
    faq: [
      { q: "How does the Rule of 72 work?", a: "Divide 72 by your annual return. At 8%, your money doubles every 9 years (72/8). At 4%, every 18 years. It reveals how powerful higher returns are." },
      { q: "Is it exact?", a: "It's a close approximation for typical rates. For 8%, the true doubling time is 9.01 years — the rule is within 1%." },
    ],
    related: ["compound-interest-calculator", "investment-calculator", "cd-calculator"],
  },
  {
    slug: "salary-raise-calculator",
    title: "Salary Raise Calculator 2026 — New Pay | US Money HQ",
    shortTitle: "Salary Raise Calculator",
    description: "Free salary raise calculator: your new salary after a raise, plus the monthly and weekly difference.",
    h1: "Salary Raise Calculator",
    sub: "What your raise means per paycheck.",
    fields: [
      { key: "salary", label: "Current salary (USD)", type: "number", default: 65000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "raise", label: "Raise (%)", type: "number", default: 5, min: 0, max: 100, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = salaryRaise(Number(v.salary) || 0, Number(v.raise) || 0);
      return [moneyRow("New salary", r.newSalary, true), moneyRow("More per month", r.monthlyDelta), moneyRow("More per week", r.weeklyDelta)];
    },
    note: "Gross figures. A 5% raise on $65k adds $3,250 a year — about $125 per bi-weekly paycheck before taxes.",
    faq: [
      { q: "What is a typical raise?", a: "3-5% is the standard merit increase range. Job switchers often negotiate 10-20% more. If your raise is below inflation, your real pay is falling." },
      { q: "Should I negotiate?", a: "Almost always. Research comparable salaries, cite specific contributions, and ask — employees who negotiate typically gain 5-10% more than the first offer." },
      { q: "What does a raise look like compounded over several years?", a: "Raises compound on your growing base. A 3% annual raise on $65,000 reaches about $75,353 after 5 years and $87,355 after 10 — 34% higher before any promotions or job changes. Negotiating 5% instead of 3% puts you near $82,958 by year 5, roughly $7,600 ahead. Small annual differences turn into large salary gaps over a career." },
    ],
    related: ["salary-after-tax-calculator", "hourly-to-salary-calculator", "salary-percentile-calculator"],
  },
  {
    slug: "social-security-calculator",
    title: "Social Security Calculator 2026 — Benefit & Break-Even Age | US Money HQ",
    shortTitle: "Social Security Calculator",
    description: "Free Social Security calculator: estimate your monthly retirement benefit by claiming age, and see the break-even age between claiming at 62, 67, or 70.",
    h1: "Social Security Calculator",
    sub: "Your estimated monthly benefit — clearly an estimate.",
    fields: [
      { key: "income", label: "Current annual income (USD)", type: "number", default: 75000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "age", label: "Your age now", type: "number", default: 45, min: 18, max: 85, step: 1, inputMode: "numeric" },
      { key: "retireAge", label: "Claiming age", type: "select", default: 67, options: [{ value: 62, label: "62 (early)" }, { value: 65, label: "65" }, { value: 67, label: "67 (full retirement)" }, { value: 70, label: "70 (delayed)" }] },
    ],
    compute: (v) => {
      const retireAge = Number(v.retireAge) || 67;
      const income = Number(v.income) || 0;
      const r = socialSecurityEstimate(Number(v.age) || 45, retireAge, income);
      const rows: ResultRow[] = [moneyRow("Est. monthly benefit", r.monthly, true), moneyRow("Est. annual benefit", r.annual), moneyRow("PIA (full retirement age)", r.pia)];
      if (r.breakEvenAge !== null) {
        rows.push({ label: "Break-even vs claiming at 67", value: "~" + r.breakEvenAge });
      } else {
        rows.push({ label: "Break-even: claim 62 vs 67", value: "~" + socialSecurityEstimate(45, 62, income).breakEvenAge });
      }
      return rows;
    },
    note: "Rough estimate using the 2026 bend points ($1,286 and $7,749) and today's income, assuming a full retirement age of 67. Two limits to know: your actual benefit is built from your 35 highest-earning years, and SSA re-indexes the bend points every year — so a younger worker's real starting benefit will be higher in nominal dollars than this estimate, though the replacement rate is what stays comparable. The break-even age is a simple cumulative cross-over — it ignores discounting, and cost-of-living raises apply to both claims. Check ssa.gov for your real statement.",
    faq: [
      { q: "When should I claim Social Security?", a: "Full retirement age is 67 for anyone born after 1960. Claiming at 62 cuts benefits ~30% permanently; waiting to 70 adds ~8% per year. The right choice depends on your health, savings, and lifespan expectations." },
      { q: "Should I claim at 62 or 67?", a: "Claiming at 62 pays 70% of your full retirement age benefit; claiming at 67 pays 100% (age 65 pays about 86.7%). The cut is permanent and applies to future cost-of-living raises too, because they are added to the smaller base. Claiming at 67 wins on total dollars if you live past roughly age 78-79; claiming at 62 wins if you do not, or if you need the cash flow sooner." },
      { q: "What is the break-even age for Social Security?", a: "It is the age at which the total dollars from claiming early catch up to — then fall behind — the total from waiting. On a simple cumulative basis (no discounting; inflation lifts both claims similarly) claiming at 62 breaks even against 67 at about age 78-79, claiming at 65 breaks even at about 80, and delaying to 70 breaks even against claiming at 67 at about 82-83. Live beyond that age and waiting wins on total dollars; live shorter and the early claim collected more. This calculator returns your own break-even age with the results." },
      { q: "What changed for Social Security in 2026?", a: "Four numbers moved. Benefits rose 2.8% with the cost-of-living adjustment effective December 2025. The wage base — the earnings ceiling subject to Social Security tax — is $184,500 for 2026, up from $176,100. The PIA bend points, which set how much of your average earnings are replaced, are $1,286 and $7,749 for 2026 (they were $1,226 and $7,391 for 2025). And one quarter of coverage now requires $1,890 of earnings. This calculator already uses the 2026 figures." },
      { q: "How do spousal benefits work?", a: "A spouse can claim up to 50% of the higher earner's full retirement age benefit — but only once the higher earner has filed. Spousal benefits earn no delayed retirement credits, so waiting past your own full retirement age adds nothing to that 50%; it only protects against the early-claiming reduction. Claiming the spousal benefit at 62 instead reduces it to about 32.5% of the worker's PIA (for a full retirement age of 67), which is a steeper cut than the worker's own early-claiming reduction. Survivor benefits follow different rules and can reach 100% of what the deceased was receiving." },
      { q: "Is my benefit taxed?", a: "Up to 85% of Social Security benefits can be taxed if your combined income exceeds $25k (single) or $32k (married). About 40% of beneficiaries owe tax on some portion." },
    ],
    related: ["retirement-calculator", "401k-calculator", "investment-calculator"],
  },
  {
    slug: "debt-snowball-calculator",
    title: "Debt Snowball Calculator 2026 — Payoff Plan | US Money HQ",
    shortTitle: "Debt Snowball Calculator",
    description: "Free debt snowball calculator: order your debts, see months to debt-free, and total interest paid — snowball or avalanche method.",
    h1: "Debt Snowball Calculator",
    sub: "Your debt-free date, method by method.",
    fields: [
      { key: "budget", label: "Monthly debt budget (USD)", type: "number", default: 700, min: 0, step: 25, inputMode: "numeric" },
      { key: "method", label: "Method", type: "select", default: "snowball", options: [{ value: "snowball", label: "Snowball (smallest first)" }, { value: "avalanche", label: "Avalanche (highest APR first)" }] },
      { key: "b1", label: "Debt 1 balance (USD)", type: "number", default: 1500, min: 0, step: 50, inputMode: "numeric" },
      { key: "a1", label: "Debt 1 APR (%)", type: "number", default: 22, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "m1", label: "Debt 1 min payment", type: "number", default: 60, min: 0, step: 5, inputMode: "numeric" },
      { key: "b2", label: "Debt 2 balance (USD)", type: "number", default: 5000, min: 0, step: 100, inputMode: "numeric" },
      { key: "a2", label: "Debt 2 APR (%)", type: "number", default: 18, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "m2", label: "Debt 2 min payment", type: "number", default: 150, min: 0, step: 5, inputMode: "numeric" },
      { key: "b3", label: "Debt 3 balance (USD)", type: "number", default: 12000, min: 0, step: 100, inputMode: "numeric" },
      { key: "a3", label: "Debt 3 APR (%)", type: "number", default: 7, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "m3", label: "Debt 3 min payment", type: "number", default: 250, min: 0, step: 5, inputMode: "numeric" },
    ],
    compute: (v) => {
      const debts = [];
      for (const i of [1, 2, 3]) {
        const bal = Number(v["b" + i]) || 0;
        if (bal > 0) debts.push({ name: "Debt " + i, balance: bal, apr: Number(v["a" + i]) || 0, min: Number(v["m" + i]) || 0 });
      }
      const r = debtSnowball(debts, Number(v.budget) || 0, String(v.method) === "avalanche" ? "avalanche" : "snowball");
      return [{ label: "Debt-free in", value: r.years > 0 ? r.years + " yrs " + r.remMonths + " mo" : r.months + " months", highlight: true }, moneyRow("Total interest paid", r.totalInterest), { label: "Method", value: String(v.method) === "avalanche" ? "Avalanche" : "Snowball" }];
    },
    note: "Snowball pays smallest balances first (momentum); avalanche pays highest APR first (least interest). Both use every freed minimum toward the next debt.",
    faq: [
      { q: "Snowball or avalanche — which is better?", a: "Avalanche saves the most money; snowball keeps you motivated. Studies show both work — the best method is the one you'll actually stick with." },
      { q: "Should my monthly budget exceed the minimums?", a: "Yes — the gap between your budget and total minimums is what accelerates payoff. Every extra dollar goes to the current target debt." },
      { q: "Is there a free debt snowball spreadsheet?", a: "You do not need Excel or Google Sheets — this calculator runs the same month-by-month math in your browser and it is free. If you want a spreadsheet anyway, the recipe is: one row per debt with its balance, APR and minimum payment; sort by smallest balance (snowball) or highest APR (avalanche); send every spare dollar to row 1; when row 1 reaches zero, roll its payment into row 2. The catch is that the ordering changes every month, so a spreadsheet has to be re-sorted by hand — this calculator re-sorts automatically and returns your debt-free month." },
    ],
    related: ["debt-payoff-calculator", "credit-card-payoff-calculator", "budget-calculator"],
  },
  {
    slug: "lease-vs-buy-calculator",
    title: "Lease vs Buy Calculator 2026 — Car | US Money HQ",
    shortTitle: "Lease vs Buy Calculator",
    description: "Free lease vs buy calculator: compare total cost of leasing vs financing a car over the lease term.",
    h1: "Lease vs Buy Calculator",
    sub: "Lease or finance — the honest comparison.",
    fields: [
      { key: "price", label: "Car price (USD)", type: "number", default: 35000, min: 1000, step: 500, inputMode: "numeric" },
      { key: "leaseMonths", label: "Lease term (months)", type: "select", default: 36, options: [{ value: 24, label: "24 months" }, { value: 36, label: "36 months" }, { value: 48, label: "48 months" }] },
      { key: "leasePayment", label: "Monthly lease payment (USD)", type: "number", default: 420, min: 0, step: 10, inputMode: "numeric" },
      { key: "residual", label: "Residual value (%)", type: "number", default: 55, min: 0, max: 90, step: 1, inputMode: "numeric" },
      { key: "rate", label: "Finance rate (%)", type: "number", default: 7, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "buyMonths", label: "Finance term (months)", type: "select", default: 60, options: [{ value: 48, label: "48 months" }, { value: 60, label: "60 months" }, { value: 72, label: "72 months" }] },
      { key: "down", label: "Down payment (USD)", type: "number", default: 3000, min: 0, step: 500, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = leaseVsBuy(Number(v.price) || 0, Number(v.leaseMonths) || 36, Number(v.leasePayment) || 0, Number(v.residual) || 55, Number(v.rate) || 7, Number(v.buyMonths) || 60, Number(v.down) || 0);
      return [moneyRow("Lease total (over term)", r.leaseTotal, true), moneyRow("Buy total (over term)", r.buyTotal), moneyRow("Buy monthly payment", r.buyPayment), { label: "Car residual value", value: "$" + r.residual.toLocaleString() }];
    },
    note: "Compares cash out over the lease term only. Leasing lets you walk away after the term; buying leaves you an asset worth the residual.",
    faq: [
      { q: "Is leasing cheaper than buying?", a: "Monthly payments are usually lower, but you own nothing at the end. Over a 36-month window, leasing often costs less cash — over 5-10 years, buying almost always wins because you keep the car." },
      { q: "What is a good residual value?", a: "55-60% for a 36-month lease is typical. Higher residual = lower payment. Negotiate the cap cost (price) hard — that's what drives the payment." },
    ],
    related: ["auto-loan-calculator", "car-affordability-calculator", "gas-cost-calculator"],
  },
  {
    slug: "mortgage-points-calculator",
    title: "Mortgage Points Calculator 2026 — Buy Down | US Money HQ",
    shortTitle: "Mortgage Points Calculator",
    description: "Free mortgage points calculator: cost of buying discount points, your reduced rate, monthly savings, and break-even.",
    h1: "Mortgage Points Calculator",
    sub: "Should you buy down your rate?",
    fields: [
      { key: "amount", label: "Loan amount (USD)", type: "number", default: 300000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (%)", type: "number", default: 6.5, min: 0, step: 0.01, inputMode: "decimal" },
      { key: "points", label: "Points to buy", type: "number", default: 1, min: 0, max: 4, step: 0.125, inputMode: "decimal" },
      { key: "years", label: "Loan term (years)", type: "select", default: 30, options: [{ value: 15, label: "15 years" }, { value: 30, label: "30 years" }] },
    ],
    compute: (v) => {
      const r = mortgagePoints(Number(v.amount) || 0, Number(v.rate) || 0, Number(v.points) || 0, Number(v.years) || 30);
      return [moneyRow("Points cost", r.pointCost), { label: "Reduced rate", value: r.reducedRate.toFixed(2) + "%" }, moneyRow("Monthly savings", r.monthlySavings), { label: "Break-even", value: r.breakevenMonths + " months" }];
    },
    note: "One point = 1% of the loan, typically cutting the rate by ~0.25%. Points pay off if you stay past break-even.",
    faq: [
      { q: "Should I buy mortgage points?", a: "Buy points if you'll stay in the home past the break-even point — usually 4-8 years. If you might move sooner, skip them or negotiate a lender credit instead." },
      { q: "Are points tax deductible?", a: "Points on a purchase mortgage are generally deductible in the year paid as mortgage interest. Refinance points must be amortized over the loan term." },
    ],
    related: ["mortgage-calculator", "closing-costs-calculator", "refinance-calculator"],
  },
  {
    slug: "price-per-square-foot-calculator",
    title: "Price Per Square Foot Calculator 2026 | US Money HQ",
    shortTitle: "Price Per Square Foot Calculator",
    description: "Free price per square foot calculator: compare home prices per square foot — the standard real estate metric.",
    h1: "Price Per Square Foot Calculator",
    sub: "The real estate metric that levels the comparison field.",
    fields: [
      { key: "price", label: "Home price (USD)", type: "number", default: 350000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "sqft", label: "Square feet", type: "number", default: 1800, min: 100, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = pricePerSqft(Number(v.price) || 0, Number(v.sqft) || 1);
      return [{ label: "Price per sq ft", value: "$" + r.pricePerSqft.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), highlight: true }];
    },
    note: "Compare like-for-like: same neighborhood, same home type. Condition and lot size move the number a lot.",
    faq: [
      { q: "What is a good price per square foot?", a: "It varies wildly by market — $150 in the Midwest, $400+ on the coasts. Only compare within the same city and home type." },
      { q: "Why do appraisers use price per sq ft?", a: "It's the quickest apples-to-apples comparison for similar homes. Appraisers combine it with condition, upgrades, lot size, and recent comps." },
    ],
    related: ["square-footage-calculator", "home-affordability-calculator", "property-tax-calculator"],
  },
  {
    slug: "construction-cost-calculator",
    title: "Construction Cost Calculator 2026 — Build Estimate | US Money HQ",
    shortTitle: "Construction Cost Calculator",
    description: "Free construction cost calculator: estimate building costs by square footage, from basic to luxury finishes.",
    h1: "Construction Cost Calculator",
    sub: "What new construction costs in your market.",
    fields: [
      { key: "sqft", label: "Building size (sq ft)", type: "number", default: 2000, min: 100, step: 100, inputMode: "numeric" },
      { key: "costPerSqft", label: "Cost per sq ft (USD)", type: "number", default: 200, min: 50, max: 1000, step: 5, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = constructionCost(Number(v.sqft) || 0, Number(v.costPerSqft) || 0);
      return [moneyRow("Total build cost", r.total, true), { label: "Per sq ft", value: "$" + r.perSqft.toFixed(2) }];
    },
    note: "Typical US new-construction runs $120-$400/sq ft depending on region and finishes. This excludes land and soft costs.",
    faq: [
      { q: "How much does it cost to build a house?", a: "Nationally, $150-$250/sq ft for mid-grade finishes — a 2,000 sq ft home runs $300k-$500k plus land. Coastal and luxury markets exceed $400/sq ft." },
      { q: "What's included in cost per square foot?", a: "Materials, labor, foundation, framing, roof, systems, and basic finishes. It excludes land, permits, design fees, and site work." },
    ],
    related: ["concrete-calculator", "square-footage-calculator", "home-equity-calculator"],
  },
  {
    slug: "calorie-deficit-calculator",
    title: "Calorie Deficit Calculator 2026 — Weight Loss Timeline | US Money HQ",
    shortTitle: "Calorie Deficit Calculator",
    description: "Free calorie deficit calculator: how long it takes to lose your target pounds at your calorie intake.",
    h1: "Calorie Deficit Calculator",
    sub: "Your weight-loss timeline, honestly calculated.",
    fields: [
      { key: "tdee", label: "Your daily TDEE (calories)", type: "number", default: 2400, min: 800, step: 50, inputMode: "numeric" },
      { key: "intake", label: "Daily calorie intake", type: "number", default: 1900, min: 800, step: 50, inputMode: "numeric" },
      { key: "target", label: "Weight to lose (lbs)", type: "number", default: 15, min: 1, max: 300, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = calorieDeficit(Number(v.tdee) || 0, Number(v.intake) || 0, Number(v.target) || 0);
      return [{ label: "Daily deficit", value: r.deficit + " cal" }, { label: "Time to target", value: r.weeks >= 0 ? r.weeks + " weeks (" + r.months + " months)" : "No deficit — eating at/above TDEE", highlight: true }];
    },
    note: "3,500 calories ≈ 1 lb of fat. A 500-calorie daily deficit loses ~1 lb/week. Get your TDEE from the TDEE calculator.",
    faq: [
      { q: "How fast should I lose weight?", a: "1-2 lbs per week is the safe, sustainable range. Faster deficits risk muscle loss and rebound. Never eat below ~1,200 (women) / ~1,500 (men) without medical guidance." },
      { q: "Do calories from exercise count?", a: "Exercise calories are notoriously overestimated. Set your TDEE activity level conservatively and treat extra workouts as bonus deficit." },
    ],
    related: ["tdee-calculator", "bmi-calculator", "body-fat-calculator"],
  },
  {
    slug: "loan-comparison-calculator",
    title: "Loan Comparison Calculator 2026 — Side by Side | US Money HQ",
    shortTitle: "Loan Comparison Calculator",
    description: "Free loan comparison calculator: compare two loans side by side — payment, interest, and total cost.",
    h1: "Loan Comparison Calculator",
    sub: "Two loans, side by side, no math required.",
    fields: [
      { key: "a1", label: "Loan A amount (USD)", type: "number", default: 20000, min: 0, step: 500, inputMode: "numeric" },
      { key: "r1", label: "Loan A rate (%)", type: "number", default: 8, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "t1", label: "Loan A term (months)", type: "number", default: 60, min: 1, max: 360, step: 1, inputMode: "numeric" },
      { key: "a2", label: "Loan B amount (USD)", type: "number", default: 20000, min: 0, step: 500, inputMode: "numeric" },
      { key: "r2", label: "Loan B rate (%)", type: "number", default: 6, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "t2", label: "Loan B term (months)", type: "number", default: 48, min: 1, max: 360, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = loanCompare(
        { amount: Number(v.a1) || 0, rate: Number(v.r1) || 0, months: Number(v.t1) || 60 },
        { amount: Number(v.a2) || 0, rate: Number(v.r2) || 0, months: Number(v.t2) || 48 }
      );
      return [moneyRow("A monthly", r.a.payment), moneyRow("A total interest", r.a.interest), moneyRow("B monthly", r.b.payment), moneyRow("B total interest", r.b.interest), { label: "Monthly difference (A−B)", value: "$" + r.diff.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), highlight: true }];
    },
    note: "Same loan math, two columns — perfect for comparing lender offers or terms.",
    faq: [
      { q: "Which loan is better?", a: "Compare total cost, not just the payment. A longer term lowers payments but adds interest — this calculator shows both sides explicitly." },
      { q: "Should I compare APR or interest rate?", a: "APR includes fees and is the truer cost. Use APR for the rate field when comparing lenders." },
    ],
    related: ["loan-calculator", "refinance-calculator", "simple-interest-calculator"],
  },
  {
    slug: "savings-rate-calculator",
    title: "Savings Rate Calculator 2026 — % of Income | US Money HQ",
    shortTitle: "Savings Rate Calculator",
    description: "Free savings rate calculator: the share of income you save, the nest egg it implies at a 4% withdrawal rate, and your years to financial independence.",
    h1: "Savings Rate Calculator",
    sub: "What percent of your income you're keeping — and how long it buys you.",
    fields: [
      { key: "income", label: "Monthly take-home income (USD)", type: "number", default: 5000, min: 0, step: 100, inputMode: "numeric" },
      { key: "saved", label: "Monthly savings (USD)", type: "number", default: 1000, min: 0, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const saved = Number(v.saved) || 0;
      const r = savingsRateTimeline(Number(v.income) || 0, saved, 5, 4);
      const rows: ResultRow[] = [
        { label: "Savings rate", value: r.rate.toFixed(1) + "%", highlight: true },
        moneyRow("Saved per year", r.annualSaved),
        moneyRow("Nest egg target (spending / 4%)", r.target),
      ];
      if (r.months == null) {
        rows.push({ label: "Time to financial independence", value: "No timeline — nothing is being saved" });
      } else {
        const yrs = Math.floor(r.months / 12);
        const mo = r.months % 12;
        rows.push({ label: "Time to financial independence", value: yrs + " yrs " + mo + " mo" });
      }
      return rows;
    },
    note: "The timeline assumes a 5% real (after-inflation) return and a 4% withdrawal rate, and it ignores fees and taxes. On those terms 10% saved takes about 51 years, 25% about 32, and 50% about 16 — the rate moves the date far more than the dollar amount does.",
    faq: [
      { q: "How long until I can retire at my savings rate?", a: "At this calculator's defaults — $5,000 of take-home pay, $1,000 saved a month — the rate is 20.0%, annual spending is $48,000, and a 4% withdrawal rate needs a $1,200,000 nest egg. Compounding $1,000 a month at a 5% real return reaches it in 436 months, or 36 yrs 4 mo. Change the savings rate and the date moves sharply: 10% takes 51 years, 15% takes 42, and 50% takes 16. The model assumes a constant return, so a bad decade early hurts more than the same decade late." },
      { q: "What is a good savings rate?", a: "The US personal saving rate has run in the mid-single digits for years, so anything in the teens is well above average, and the FIRE community treats 50%+ as the target. What matters more than the label is the direction of travel: at constant income, moving from 10% to 15% cuts the years to financial independence from 50.9 to 42.4 — 8.5 years, for five points of income redirected." },
      { q: "Is 20% saved measured before or after tax?", a: "This calculator uses take-home pay because that is what you actually divide up each month. A rate quoted against gross income is lower for the same dollar amount, since the denominator carries the tax and deduction wedge — often 25% or more. Published savings rates are usually gross-based, so compare like with like before deciding your rate is behind." },
      { q: "Does savings rate include retirement contributions?", a: "Yes — 401k deferrals, IRA contributions and any employer match all count as money you kept rather than spent. Employer match belongs in the numerator because it is compensation you chose to save, even though it never appears in your take-home pay. Note the asymmetry: the match raises your savings without raising your income, so add it to the saved figure and leave income at take-home." },
    ],
    related: ["budget-calculator", "net-worth-calculator", "investment-calculator"],
  },
  {
    slug: "tax-refund-calculator",
    title: "Tax Refund Calculator 2026 — Refund or Owed | US Money HQ",
    shortTitle: "Tax Refund Calculator",
    description: "Free tax refund calculator: estimate your federal refund or amount owed from income and taxes withheld.",
    h1: "Tax Refund Calculator",
    sub: "Refund or bill — estimate before filing.",
    fields: [
      { key: "income", label: "Annual income (USD)", type: "number", default: 75000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "withheld", label: "Federal tax withheld (USD)", type: "number", default: 9000, min: 0, step: 100, inputMode: "numeric" },
      { key: "filing", label: "Filing status", type: "select", default: "single", options: [{ value: "single", label: "Single" }, { value: "married", label: "Married filing jointly" }] },
    ],
    compute: (v) => {
      const r = taxRefundEstimate(Number(v.income) || 0, Number(v.withheld) || 0, String(v.filing) === "married" ? "married" : "single");
      return [moneyRow("Estimated refund", r.refund, true), moneyRow("Amount owed", r.owed), moneyRow("Actual federal tax", r.tax)];
    },
    note: "Estimate based on standard deduction only — credits, deductions, and other income change the real number.",
    faq: [
      { q: "Is a big refund good?", a: "A refund means you over-withheld — you gave the government an interest-free loan. Most people prefer to break even or owe a little. Adjust your W-4 if refunds top $1,000." },
      { q: "How do I check what was withheld?", a: "Look at box 2 of your W-2 or the 'Federal income tax withheld' line on your paystubs. This calculator compares that total to your actual tax." },
      { q: "Does this calculator include dependents?", a: "No — it uses the standard deduction and the single or married brackets only, so it does not model dependents, credits, or Head of Household status. Dependents change your return mostly through credits rather than the tax brackets, and a credit moves your refund dollar for dollar: on the $75,000 default with $9,000 withheld the tool shows a $1,330 refund and a $5,000 refundable credit would raise it to $6,330. Claiming a dependent can also make you eligible for Head of Household, which carries a larger standard deduction and wider brackets than single — run the numbers with a preparer if that applies to you." },
    ],
    related: ["tax-calculator", "salary-after-tax-calculator", "tax-bracket-calculator"],
  },
  {
    slug: "stock-profit-calculator",
    title: "Stock Profit Calculator 2026 — ROI & Gain | US Money HQ",
    shortTitle: "Stock Profit Calculator",
    description: "Free stock profit calculator: your gain, ROI, and commission when buying and selling shares.",
    h1: "Stock Profit Calculator",
    sub: "Buy price, sell price — what you actually keep.",
    fields: [
      { key: "shares", label: "Shares", type: "number", default: 100, min: 1, step: 1, inputMode: "numeric" },
      { key: "buy", label: "Buy price per share (USD)", type: "number", default: 50, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "sell", label: "Sell price per share (USD)", type: "number", default: 65, min: 0, step: 0.5, inputMode: "decimal" },
      { key: "commission", label: "Commission (%)", type: "number", default: 0.5, min: 0, max: 5, step: 0.1, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = stockProfit(Number(v.shares) || 0, Number(v.buy) || 0, Number(v.sell) || 0, Number(v.commission) || 0);
      return [moneyRow("Total profit", r.profit, true), { label: "ROI", value: r.roi.toFixed(2) + "%" }, moneyRow("Buy total", r.buyTotal), moneyRow("Sell total", r.sellTotal)];
    },
    note: "Does not include capital gains tax — run the result through the capital gains calculator for after-tax profit.",
    faq: [
      { q: "What is ROI on stocks?", a: "ROI = profit ÷ cost basis. $1,500 profit on a $5,000 position is 30%. Compare it against the market's return over the same period to judge performance." },
      { q: "Are stock profits taxable?", a: "Yes — short-term gains (under 1 year) are taxed as ordinary income; long-term gains at 0/15/20%. Use the capital gains calculator for the tax side." },
    ],
    related: ["capital-gains-calculator", "dividend-calculator", "roi-calculator"],
  },
  {
    slug: "investment-property-calculator",
    title: "Investment Property Calculator 2026 — Rental ROI | US Money HQ",
    shortTitle: "Investment Property Calculator",
    description: "Free investment property calculator: monthly cash flow, cap rate, and cash-on-cash return for a rental.",
    h1: "Investment Property Calculator",
    sub: "Is that rental actually a good deal?",
    fields: [
      { key: "price", label: "Purchase price (USD)", type: "number", default: 250000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "down", label: "Down payment (%)", type: "number", default: 20, min: 0, max: 100, step: 1, inputMode: "numeric" },
      { key: "rent", label: "Monthly rent (USD)", type: "number", default: 1800, min: 0, step: 50, inputMode: "numeric" },
      { key: "expenses", label: "Monthly expenses (USD)", type: "number", default: 400, min: 0, step: 25, inputMode: "numeric" },
      { key: "rate", label: "Mortgage rate (%)", type: "number", default: 7, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "years", label: "Loan term (years)", type: "select", default: 30, options: [{ value: 15, label: "15 years" }, { value: 30, label: "30 years" }] },
    ],
    compute: (v) => {
      const r = investmentProperty(Number(v.price) || 0, Number(v.down) || 0, Number(v.rent) || 0, Number(v.expenses) || 0, Number(v.rate) || 0, Number(v.years) || 30);
      return [moneyRow("Monthly mortgage", r.monthlyPayment), moneyRow("Monthly cash flow", r.monthlyCashFlow, true), { label: "Cap rate", value: r.capRate.toFixed(2) + "%" }, { label: "Cash-on-cash return", value: r.cashOnCash.toFixed(2) + "%" }];
    },
    note: "Expenses should include property tax, insurance, maintenance (1% of value/year), vacancy, and management. Most markets target 1%+ rent-to-price ratio.",
    faq: [
      { q: "What is a good cap rate?", a: "5-8% is typical for single-family rentals; 8-12% for multi-family in secondary markets. Cap rate = net operating income ÷ price — higher means better cash yield." },
      { q: "What is cash-on-cash return?", a: "Annual cash flow ÷ cash invested (down payment + closing costs). It measures return on YOUR money, not the property's value — 8-12% is a solid target." },
    ],
    related: ["mortgage-calculator", "home-affordability-calculator", "roi-calculator"],
  },
  {
    slug: "escrow-calculator",
    title: "Escrow Calculator 2026 — Monthly Tax & Insurance | US Money HQ",
    shortTitle: "Escrow Calculator",
    description: "Free mortgage escrow calculator: monthly property tax and insurance escrow included in your payment.",
    h1: "Escrow Calculator",
    sub: "What your lender holds for taxes and insurance.",
    fields: [
      { key: "price", label: "Home price (USD)", type: "number", default: 350000, min: 10000, step: 5000, inputMode: "numeric" },
      { key: "down", label: "Down payment (%)", type: "number", default: 20, min: 0, max: 100, step: 1, inputMode: "numeric" },
      { key: "taxRate", label: "Property tax rate (%)", type: "number", default: 1.1, min: 0, max: 5, step: 0.05, inputMode: "decimal" },
      { key: "insurance", label: "Annual insurance (USD)", type: "number", default: 1500, min: 0, step: 50, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = escrowEstimate(Number(v.price) || 0, Number(v.down) || 0, Number(v.taxRate) || 0, Number(v.insurance) || 0);
      return [moneyRow("Monthly escrow", r.monthlyEscrow, true), moneyRow("Annual property tax", r.annualPropertyTax), moneyRow("Annual insurance", r.annualInsurance)];
    },
    note: "The national average property tax rate is about 1.1% of home value. Check your county's actual rate.",
    faq: [
      { q: "Is escrow required?", a: "Lenders require escrow for property tax and insurance when you put down less than 20%. With 20%+ down, you may opt out and pay them yourself." },
      { q: "Why does my escrow payment change?", a: "Lenders do an annual escrow analysis. When tax or insurance premiums rise, your monthly escrow increases to cover the new total and any shortfall." },
      { q: "Which taxes does escrow pay?", a: "Property taxes only — plus homeowners insurance. Escrow never covers income tax or sales tax. Your servicer collects 1/12 of the annual property tax bill each month and pays the county when it comes due. On a $350,000 home at a 1.1% rate that is $3,850 a year, or $320.83 a month, plus $125 a month for a $1,500 insurance policy." },
    ],
    related: ["mortgage-calculator", "property-tax-calculator", "closing-costs-calculator"],
  },
  {
    slug: "commission-calculator",
    title: "Commission Calculator 2026 — Real Estate & Sales | US Money HQ",
    shortTitle: "Commission Calculator",
    description: "Free commission calculator: real estate agent commission and net to seller from any sale price and rate.",
    h1: "Commission Calculator",
    sub: "What the agent earns — and what you keep.",
    fields: [
      { key: "price", label: "Sale price (USD)", type: "number", default: 400000, min: 1000, step: 5000, inputMode: "numeric" },
      { key: "rate", label: "Commission rate (%)", type: "number", default: 5, min: 0, max: 10, step: 0.25, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = commissionCalc(Number(v.price) || 0, Number(v.rate) || 0);
      return [moneyRow("Total commission", r.commission, true), moneyRow("Net to seller", r.netToSeller)];
    },
    note: "Typical US real estate commission is 5-6%, usually split between buyer's and seller's agents. The rate is negotiable.",
    faq: [
      { q: "Can I negotiate commission?", a: "Yes — commission has always been negotiable, and 2024 rule changes made it more explicit. Flat-fee and discount brokers offer 1-2% alternatives." },
      { q: "Who pays the commission?", a: "Traditionally the seller pays, and it's split between both agents. Buyers may now negotiate their own agent's compensation directly under the new rules." },
    ],
    related: ["price-per-square-foot-calculator", "property-tax-calculator", "closing-costs-calculator"],
  },
  {
    slug: "rmd-calculator",
    title: "RMD Calculator 2026 — Required Minimum Distribution | US Money HQ",
    shortTitle: "RMD Calculator",
    description: "Free RMD calculator: your required minimum distribution from retirement accounts using IRS life expectancy factors.",
    h1: "RMD Calculator",
    sub: "What the IRS requires you to withdraw.",
    fields: [
      { key: "balance", label: "Account balance (USD)", type: "number", default: 500000, min: 0, step: 10000, inputMode: "numeric" },
      { key: "age", label: "Your age this year", type: "number", default: 73, min: 72, max: 100, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = rmdEstimate(Number(v.balance) || 0, Number(v.age) || 73);
      return [moneyRow("Required distribution", r.rmd, true), { label: "Life expectancy factor", value: String(r.factor) }];
    },
    note: "RMDs start at age 73 for anyone born after 1960 (age 75 for those born in 1960+). Missing an RMD carries a 25% penalty (10% if corrected quickly).",
    faq: [
      { q: "When do RMDs start?", a: "Age 73 if you were born between 1951-1959, age 75 if born in 1960 or later. Your first RMD can be delayed to April 1 of the year after you turn the RMD age." },
      { q: "Which accounts have RMDs?", a: "Traditional IRAs, 401(k)s, and similar employer plans. Roth IRAs have no RMDs during your lifetime — a key reason savers convert." },
    ],
    related: ["retirement-calculator", "401k-calculator", "tax-bracket-calculator"],
  },
  {
    slug: "savings-bonds-calculator",
    title: "Savings Bonds Calculator 2026 — EE & I Bonds | US Money HQ",
    shortTitle: "Savings Bonds Calculator",
    description: "Free savings bond calculator: what your bond is worth with semi-annual compounding at a fixed rate.",
    h1: "Savings Bonds Calculator",
    sub: "Your bond's value, grown semi-annually.",
    fields: [
      { key: "face", label: "Face value (USD)", type: "number", default: 1000, min: 25, step: 25, inputMode: "numeric" },
      { key: "rate", label: "Annual rate (%)", type: "number", default: 2.5, min: 0, max: 10, step: 0.1, inputMode: "decimal" },
      { key: "years", label: "Years held", type: "number", default: 10, min: 1, max: 30, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = savingsBondValue(Number(v.face) || 0, Number(v.rate) || 0, Number(v.years) || 10);
      return [moneyRow("Current value", r.value, true), moneyRow("Gain", r.gain)];
    },
    note: "EE bonds earn a fixed rate and double after 20 years. I bonds adjust for inflation. Use the current rate from TreasuryDirect for accuracy.",
    faq: [
      { q: "EE vs I bonds — what's the difference?", a: "EE bonds pay a fixed rate set at purchase (and are guaranteed to double in 20 years). I bonds pay a variable rate tied to inflation, protecting purchasing power." },
      { q: "Are savings bond gains taxable?", a: "Yes — interest is exempt from state tax but subject to federal tax, unless used for qualified education expenses (education exclusion)." },
      { q: "How much does a $1,000 savings bond cost?", a: "One thousand dollars. Electronic EE and I bonds are both sold at face value, so a $1,000 bond costs $1,000. The half-price figure people remember comes from paper EE bonds, which were sold at 50% of face value and stopped being issued on 1 January 2012 — a paper $1,000 EE bond really did cost $500. Electronic EE bonds still carry the 20-year doubling guarantee, which implies about 3.53% a year compounded semi-annually. Minimum purchase is $25; the cap is $10,000 per person per series each calendar year." },
    ],
    related: ["cd-calculator", "compound-interest-calculator", "investment-calculator"],
  },
  {
    slug: "tile-calculator",
    title: "Tile Calculator 2026 — Tiles Needed & Cost | US Money HQ",
    shortTitle: "Tile Calculator",
    description: "Free tile calculator: how many tiles you need for any floor or wall, with waste, boxes, and coverage.",
    h1: "Tile Calculator",
    sub: "Tiles, boxes, and coverage — with waste built in.",
    fields: [
      { key: "area", label: "Area to cover (sq ft)", type: "number", default: 200, min: 1, step: 10, inputMode: "numeric" },
      { key: "size", label: "Tile size (inches)", type: "select", default: 12, options: [{ value: 6, label: "6x6" }, { value: 12, label: "12x12" }, { value: 18, label: "18x18" }, { value: 24, label: "24x24" }] },
      { key: "waste", label: "Waste allowance (%)", type: "number", default: 10, min: 0, max: 30, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = tileNeeds(Number(v.area) || 0, Number(v.size) || 12, Number(v.waste) || 10);
      return [{ label: "Tiles needed", value: String(r.tiles), highlight: true }, { label: "Boxes (10-tile)", value: String(r.boxes) }, { label: "Coverage per tile", value: r.perTile.toFixed(2) + " sq ft" }];
    },
    note: "Add 10% waste for cuts and breakage — 15% for diagonal or large-format patterns.",
    faq: [
      { q: "How much extra tile should I buy?", a: "10% for straight layouts, 15% for diagonal or herringbone. Keep the extras — matching dye lots later is nearly impossible." },
      { q: "What size tiles are easiest to install?", a: "12x12 and 12x24 are DIY-friendly. Large format (24x24+) needs perfectly flat floors and more skill." },
    ],
    related: ["square-footage-calculator", "carpet-calculator", "concrete-calculator"],
  },
  {
    slug: "fence-calculator",
    title: "Fence Calculator 2026 — Panels & Materials | US Money HQ",
    shortTitle: "Fence Calculator",
    description: "Free fence calculator: how many panels you need for any fence run, with total width.",
    h1: "Fence Calculator",
    sub: "Panel count for your fence line, instantly.",
    fields: [
      { key: "length", label: "Fence length (feet)", type: "number", default: 120, min: 1, step: 10, inputMode: "numeric" },
      { key: "panel", label: "Panel width (feet)", type: "select", default: 8, options: [{ value: 6, label: "6 ft" }, { value: 8, label: "8 ft" }] },
    ],
    compute: (v) => {
      const r = fenceNeeds(Number(v.length) || 0, Number(v.panel) || 8);
      return [{ label: "Panels needed", value: String(r.panels), highlight: true }, { label: "Total panel width", value: r.totalWidth + " ft" }];
    },
    note: "Add one post per panel plus an end post. Gates replace one panel section.",
    faq: [
      { q: "How many posts do I need?", a: "One post at each end plus one per panel. A 120 ft run with 8-ft panels = 15 panels + 16 posts (concrete set)." },
      { q: "Wood, vinyl, or chain link?", a: "Wood costs least but needs staining every 2-3 years. Vinyl lasts decades with zero maintenance. Chain link is cheapest per foot but lacks privacy." },
    ],
    related: ["gravel-calculator", "sod-calculator", "topsoil-calculator"],
  },
  {
    slug: "gravel-calculator",
    title: "Gravel Calculator 2026 — Cubic Yards & Cost | US Money HQ",
    shortTitle: "Gravel Calculator",
    description: "Free gravel calculator: cubic yards and tons of gravel for driveways, paths, and beds, with cost.",
    h1: "Gravel Calculator",
    sub: "Cubic yards, tons, and cost — in seconds.",
    fields: [
      { key: "length", label: "Length (feet)", type: "number", default: 30, min: 1, step: 5, inputMode: "numeric" },
      { key: "width", label: "Width (feet)", type: "number", default: 12, min: 1, step: 1, inputMode: "numeric" },
      { key: "depth", label: "Depth (inches)", type: "number", default: 4, min: 1, max: 24, step: 0.5, inputMode: "decimal" },
      { key: "price", label: "Price per yard (USD)", type: "number", default: 45, min: 0, step: 5, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = gravelNeeds(Number(v.length) || 0, Number(v.width) || 0, Number(v.depth) || 4, Number(v.price) || 0);
      return [{ label: "Cubic yards", value: String(r.cubicYards), highlight: true }, { label: "Approx. tons", value: String(r.tons) }, moneyRow("Material cost", r.cost)];
    },
    note: "Crushed stone weighs ~1.4 tons per yard. Driveways typically need 4-6 inches of gravel.",
    faq: [
      { q: "How deep should gravel be?", a: "Walkways: 2 inches. Driveways: 4-6 inches in two layers (large base + small top). Drainage areas may need more." },
      { q: "Should I buy by the yard or by the bag?", a: "Any project over half a yard — buy bulk. Delivery typically costs less than 40+ bags." },
    ],
    related: ["topsoil-calculator", "mulch-calculator", "concrete-calculator"],
  },
  {
    slug: "topsoil-calculator",
    title: "Topsoil Calculator 2026 — Yards Needed | US Money HQ",
    shortTitle: "Topsoil Calculator",
    description: "Free topsoil calculator: cubic yards of topsoil for lawns and gardens, with cost.",
    h1: "Topsoil Calculator",
    sub: "How much soil your yard needs.",
    fields: [
      { key: "length", label: "Length (feet)", type: "number", default: 20, min: 1, step: 5, inputMode: "numeric" },
      { key: "width", label: "Width (feet)", type: "number", default: 10, min: 1, step: 1, inputMode: "numeric" },
      { key: "depth", label: "Depth (inches)", type: "number", default: 3, min: 0.5, max: 24, step: 0.5, inputMode: "decimal" },
      { key: "price", label: "Price per yard (USD)", type: "number", default: 25, min: 0, step: 5, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = gravelNeeds(Number(v.length) || 0, Number(v.width) || 0, Number(v.depth) || 3, Number(v.price) || 0);
      return [{ label: "Cubic yards", value: String(r.cubicYards), highlight: true }, moneyRow("Material cost", r.cost)];
    },
    note: "Topsoil runs $15-$40 per yard delivered. Use 3-4 inches for new lawns, 6+ for raised beds.",
    faq: [
      { q: "How much topsoil do I need for a new lawn?", a: "3-4 inches is the sweet spot. A 500 sq ft lawn at 3 inches needs about 4.6 cubic yards." },
      { q: "Screened or unscreened topsoil?", a: "Screened is weed-free and consistent — worth it for lawns. Unscreened is fine for bulk fill and beds you'll till." },
    ],
    related: ["gravel-calculator", "mulch-calculator", "sod-calculator"],
  },
  {
    slug: "carpet-calculator",
    title: "Carpet Calculator 2026 — Sq Ft, Stairs & Cost | US Money HQ",
    shortTitle: "Carpet Calculator",
    description: "Free carpet calculator: square feet, square yards, and cost for any room — plus how much carpet stairs need.",
    h1: "Carpet Calculator",
    sub: "Carpet area and cost, room by room.",
    fields: [
      { key: "length", label: "Room length (feet)", type: "number", default: 14, min: 1, step: 1, inputMode: "numeric" },
      { key: "width", label: "Room width (feet)", type: "number", default: 12, min: 1, step: 1, inputMode: "numeric" },
      { key: "price", label: "Price per sq ft (USD)", type: "number", default: 3.5, min: 0, step: 0.25, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = carpetNeeds(Number(v.length) || 0, Number(v.width) || 0, Number(v.price) || 0);
      return [{ label: "Square feet", value: String(r.sqft), highlight: true }, { label: "Square yards", value: String(r.sqYards) }, moneyRow("Carpet cost", r.cost)];
    },
    note: "Carpet is sold by the square yard but priced per sq ft — this calculator shows both. Installers add ~10% for seams and waste.",
    faq: [
      { q: "Carpet by square foot or yard?", a: "Retail shows per sq ft; installers quote per sq yd (9 sq ft). Always compare the same unit." },
      { q: "What does carpet installation cost?", a: "$2-$4 per sq ft including padding and labor, on top of carpet. Move furniture and removal add fees." },
      { q: "How much carpet do I need for stairs?", a: "Stairs are not a rectangle, so measure each step and add it to the room total. One step takes tread depth + riser height + about 2 inches where the carpet folds over the nose: 10 in + 7.5 in + 2 in = 19.5 in (1.63 ft) of carpet run. At a 3 ft stair width that is 4.88 sq ft per step, so 13 steps comes to about 63 sq ft (7 sq yd) and 12 steps to about 58.5 sq ft. Order roughly 10% more — 70 sq ft covers a 13-step flight with waste — and add that figure on top of the area this calculator returns for the rooms." },
      { q: "Is the price per square foot or per square yard?", a: "Both are quoted, and that is why carpet estimates look so far apart. Retail is usually per sq ft, installers per sq yd. Multiply the per-sq-ft price by 9 to compare: $3.50 per sq ft is $31.50 per sq yd. This calculator shows the area in both units so you can check a quote whichever way it is written." },
    ],
    related: ["square-footage-calculator", "tile-calculator", "wallpaper-calculator"],
  },
  {
    slug: "wallpaper-calculator",
    title: "Wallpaper Calculator 2026 — Rolls With Pattern Repeat | US Money HQ",
    shortTitle: "Wallpaper Calculator",
    description: "Free wallpaper calculator: rolls needed for any room, with a pattern-repeat allowance, wall area, and 10% cutting waste.",
    h1: "Wallpaper Calculator",
    sub: "Rolls for your room, no math required.",
    fields: [
      { key: "length", label: "Room length (feet)", type: "number", default: 12, min: 1, step: 1, inputMode: "numeric" },
      { key: "width", label: "Room width (feet)", type: "number", default: 10, min: 1, step: 1, inputMode: "numeric" },
      { key: "height", label: "Wall height (feet)", type: "number", default: 8, min: 1, step: 1, inputMode: "numeric" },
      { key: "coverage", label: "Roll coverage (sq ft)", type: "number", default: 56, min: 10, step: 1, inputMode: "numeric" },
      { key: "repeat", label: "Pattern repeat (inches, 0 = plain)", type: "number", default: 0, min: 0, max: 36, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const repeat = Number(v.repeat) || 0;
      const r = wallpaperNeeds(Number(v.length) || 0, Number(v.width) || 0, Number(v.height) || 8, Number(v.coverage) || 56, repeat);
      const rows: ResultRow[] = [{ label: "Wall area", value: r.wallArea + " sq ft" }];
      if (repeat > 0) rows.push({ label: "Extra paper for pattern repeat", value: "+" + r.repeatExtra + " sq ft (" + r.wastePct + "% total waste)" });
      rows.push({ label: "Rolls needed", value: String(r.rolls), highlight: true });
      return rows;
    },
    note: "Standard rolls cover ~56 sq ft. A straight-match pattern costs one repeat of paper per strip — enter the repeat and that is added automatically. Doors and windows are not subtracted; allow roughly 21 sq ft per door and 15 sq ft per window.",
    faq: [
      { q: "How do I subtract windows and doors?", a: "A standard door is ~21 sq ft, a double window ~15 sq ft. Subtract them from the wall area before dividing by roll coverage — or simply buy one roll less if you have several large openings and a plain paper." },
      { q: "How do I account for a pattern repeat?", a: "Measure the distance between two identical points in the pattern — it is printed on the roll label, usually 12-24 inches. Enter it and the calculator adds one repeat of paper per strip, because every strip must be cut so the pattern lines up with the strip beside it. On an 8 ft wall that lands at roughly 20-35% total waste depending on the repeat (12 in = 22.5%, 18 in = 28.75%, 24 in = 35%), against 10% for plain paper. Enter 0 for a random match, texture, or solid." },
      { q: "How much do wallpaper rolls cost?", a: "Budget rolls run $20-$40; designer runs $60-$150+. The calculator gives rolls — multiply by your price point." },
    ],
    related: ["paint-calculator", "carpet-calculator", "square-footage-calculator"],
  },
  {
    slug: "sod-calculator",
    title: "Sod Calculator 2026 — Pallets & Cost | US Money HQ",
    shortTitle: "Sod Calculator",
    description: "Free sod calculator: square feet, pallets, and cost to sod your lawn.",
    h1: "Sod Calculator",
    sub: "Instant lawn, correctly measured.",
    fields: [
      { key: "length", label: "Lawn length (feet)", type: "number", default: 40, min: 1, step: 5, inputMode: "numeric" },
      { key: "width", label: "Lawn width (feet)", type: "number", default: 25, min: 1, step: 5, inputMode: "numeric" },
      { key: "price", label: "Price per pallet (USD)", type: "number", default: 250, min: 0, step: 10, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = sodNeeds(Number(v.length) || 0, Number(v.width) || 0, Number(v.price) || 0);
      return [{ label: "Square feet", value: String(r.sqft), highlight: true }, { label: "Pallets (450 sq ft each)", value: String(r.pallets) }, moneyRow("Sod cost", r.cost)];
    },
    note: "One pallet covers ~450 sq ft. Add 5-10% for cutting around curves and beds.",
    faq: [
      { q: "Sod or seed?", a: "Sod gives an instant lawn but costs 5-10x more. Seed is cheaper but needs 6-8 weeks of careful watering." },
      { q: "When should I lay sod?", a: "Early fall or spring — cool temperatures and rain help it root. Never lay sod on frozen or flooded ground." },
      { q: "How many pallets of sod do I need for 1,000 sq ft?", a: "Three. A pallet covers about 450 sq ft and suppliers do not sell a partial pallet, so 1,000 ÷ 450 = 2.2 rounds up to 3 pallets — 1,350 sq ft delivered, roughly 35% more than the lawn measures. That spare is not wasted: cut-offs around beds, curves and walkways use it up quickly. The same math at 2,000 sq ft gives 5 pallets (2,250 sq ft). This calculator already rounds up to whole pallets for you." },
      { q: "How much sod can one person lay in a day?", a: "About 500-750 sq ft for one fit person doing their own ground prep, so a single 450 sq ft pallet is a realistic day's work once you include tilling, levelling and the first watering. Professional crews with a machine lay 2,000 sq ft or more. A wet pallet weighs roughly 1,500-2,500 lb, so arrange help or equipment to unload it, and lay the sod within 24-48 hours of delivery — stacked rolls heat up and yellow quickly." },
    ],
    related: ["topsoil-calculator", "gravel-calculator", "mulch-calculator"],
  },
  {
    slug: "drywall-calculator",
    title: "Drywall Calculator 2026 — Sheets Needed | US Money HQ",
    shortTitle: "Drywall Calculator",
    description: "Free drywall calculator: 4x8 sheets for walls and ceiling, with openings subtracted.",
    h1: "Drywall Calculator",
    sub: "Sheets for the whole room — walls and ceiling.",
    fields: [
      { key: "length", label: "Room length (feet)", type: "number", default: 12, min: 1, step: 1, inputMode: "numeric" },
      { key: "width", label: "Room width (feet)", type: "number", default: 10, min: 1, step: 1, inputMode: "numeric" },
      { key: "height", label: "Wall height (feet)", type: "number", default: 8, min: 1, step: 1, inputMode: "numeric" },
      { key: "openings", label: "Doors + windows (sq ft)", type: "number", default: 60, min: 0, step: 5, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = drywallNeeds(Number(v.length) || 0, Number(v.width) || 0, Number(v.height) || 8, Number(v.openings) || 0);
      return [{ label: "Drywall area", value: r.area + " sq ft" }, { label: "4x8 sheets", value: String(r.sheets), highlight: true }];
    },
    note: "Standard 4x8 sheets cover 32 sq ft. Add 10% for cuts and mistakes.",
    faq: [
      { q: "4x8 or 4x12 sheets?", a: "4x12 sheets mean fewer seams on 8-foot walls, but they need two people to carry. DIYers should stick with 4x8." },
      { q: "What thickness do I need?", a: "1/2-inch for walls and ceilings in homes; 5/8-inch for garages, fire-rated, or commercial. 1/4-inch is for curved surfaces." },
    ],
    related: ["paint-calculator", "concrete-calculator", "square-footage-calculator"],
  },
  {
    slug: "heart-rate-calculator",
    title: "Heart Rate Calculator 2026 — Target Zones | US Money HQ",
    shortTitle: "Heart Rate Calculator",
    description: "Free heart rate calculator: max heart rate and target training zones by age and resting rate.",
    h1: "Heart Rate Calculator",
    sub: "Train in the right zone, every workout.",
    fields: [
      { key: "age", label: "Your age", type: "number", default: 35, min: 15, max: 90, step: 1, inputMode: "numeric" },
      { key: "rest", label: "Resting heart rate (bpm)", type: "number", default: 65, min: 30, max: 120, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = heartRate(Number(v.age) || 35, Number(v.rest) || 65);
      return [{ label: "Max heart rate", value: String(r.max), highlight: true }, { label: "Moderate zone (50-70%)", value: r.zone50 + "-" + Math.round(r.max * 0.7) + " bpm" }, { label: "Vigorous zone (70-85%)", value: Math.round(r.max * 0.7) + "-" + r.zone85 + " bpm" }, { label: "Karvonen target (50-85%)", value: r.targetLow + "-" + r.targetHigh + " bpm" }];
    },
    note: "Uses the 220-age formula plus the Karvonen method with your resting rate — more accurate than age alone.",
    faq: [
      { q: "What is a good resting heart rate?", a: "60-100 bpm is normal; well-trained athletes often sit at 40-60. A lower resting rate usually means better cardiovascular fitness." },
      { q: "What zone should I train in?", a: "Moderate (50-70%) for fat-burning and base fitness; vigorous (70-85%) for cardio improvement. Mix both across the week." },
    ],
    related: ["tdee-calculator", "bmi-calculator", "calorie-deficit-calculator"],
  },
  {
    slug: "percentage-change-calculator",
    title: "Percentage Change Calculator 2026 — % Increase/Decrease | US Money HQ",
    shortTitle: "Percentage Change Calculator",
    description: "Free percentage change calculator: percent increase or decrease between two numbers, with the absolute difference.",
    h1: "Percentage Change Calculator",
    sub: "From-to percent change, instantly.",
    fields: [
      { key: "from", label: "Original value", type: "number", default: 100, min: -99999999, step: 1, inputMode: "decimal" },
      { key: "to", label: "New value", type: "number", default: 125, min: -99999999, step: 1, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = percentChange(Number(v.from) || 0, Number(v.to) || 0);
      return [{ label: "Percent change", value: (r.change >= 0 ? "+" : "") + r.change.toFixed(2) + "%", highlight: true }, { label: "Absolute difference", value: (r.absolute >= 0 ? "+" : "") + r.absolute.toLocaleString() }];
    },
    note: "Percent change = (new − old) ÷ |old| × 100. Use it for prices, salaries, stock moves, and revenue.",
    faq: [
      { q: "How do I calculate percentage change?", a: "Subtract the original from the new value, divide by the original (absolute value), multiply by 100. $50 to $60 = +20%." },
      { q: "Why does a 50% loss need a 100% gain to recover?", a: "Percentages compound on different bases. $100 → $50 is −50%, but $50 → $100 is +100%. Always compare in dollars when the direction matters." },
    ],
    related: ["percentage-calculator", "discount-calculator", "inflation-calculator"],
  },
  {
    slug: "how-long-will-my-money-last-calculator",
    title: "How Long Will My Money Last Calculator 2026 — With Inflation | US Money HQ",
    shortTitle: "How Long Will My Money Last Calculator",
    description: "Free retirement withdrawal calculator: how long your savings last with monthly withdrawals, investment growth and inflation. Nominal and inflation-adjusted answers side by side.",
    h1: "How Long Will My Money Last Calculator",
    sub: "Withdrawal longevity, honestly projected — with or without inflation.",
    fields: [
      { key: "balance", label: "Savings balance (USD)", type: "number", default: 500000, min: 0, step: 10000, inputMode: "numeric" },
      { key: "withdrawal", label: "Monthly withdrawal (USD)", type: "number", default: 2500, min: 0, step: 100, inputMode: "numeric" },
      { key: "rate", label: "Annual return (%)", type: "number", default: 5, min: 0, max: 15, step: 0.5, inputMode: "decimal" },
      { key: "inflation", label: "Inflation (%/yr, 0 = ignore)", type: "number", default: 2.5, min: 0, max: 10, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const balance = Number(v.balance) || 0;
      const withdrawal = Number(v.withdrawal) || 0;
      const rate = Number(v.rate) || 0;
      const inflation = Number(v.inflation) || 0;
      const r = moneyLasts(balance, withdrawal, rate, inflation);
      const label = r.years > 0 ? r.years + " yrs " + r.remMonths + " mo" : r.months + " months";
      const rows: ResultRow[] = [{ label: "Money lasts (spending keeps up with inflation)", value: label, highlight: true }];
      if (inflation > 0) {
        const nominal = moneyLasts(balance, withdrawal, rate, 0);
        const nLabel = nominal.years > 0 ? nominal.years + " yrs " + nominal.remMonths + " mo" : nominal.months + " months";
        rows.push({ label: "Money lasts if inflation is ignored", value: nLabel });
        rows.push(moneyRow("Spending in final year (per month)", r.finalYearWithdrawal));
        rows.push(moneyRow("That spending in today's dollars", r.realFinalWithdrawal));
      }
      rows.push(moneyRow("Remaining at end", r.finalBalance));
      return rows;
    },
    note: "The 4% rule: withdraw no more than 4% of your portfolio per year to make it last 30 years. This calculator lets you stress-test your actual numbers. Inflation is the input most projections leave out — at 2.5% it cuts the runway by roughly 40% on a moderate-return portfolio, so leave it on unless you specifically want the nominal figure.",
    faq: [
      { q: "How long will my money last with inflation?", a: "$500,000 at $2,500 a month with a 5% return lasts 35 yrs 11 mo if you ignore inflation. Raise spending 2.5% a year — what real retirement costs do — and the same portfolio lasts 22 yrs 1 mo. The gap is 13 yrs 10 mo, which is why a nominal-only projection is the single most common retirement maths error. Enter your own figures and compare the two rows." },
      { q: "What inflation rate should I use?", a: "2.5% is the long-run US average and the Federal Reserve's target is 2%. Use 3% to be conservative, or 3.5-4% if your spending is concentrated in healthcare, which inflates faster than the headline CPI. Setting inflation to 0 gives the nominal projection that most calculators show." },
      { q: "How does Social Security change this?", a: "Do not model Social Security as extra savings. Enter only the shortfall your portfolio has to cover: monthly spending minus your Social Security benefit. If you need $5,000 a month and your benefit is $2,400, put $2,600 in the withdrawal field. Benefits are CPI-indexed, so the inflation rate you enter still applies to the gap." },
      { q: "What is the 4% rule?", a: "Withdraw 4% of your starting balance in year one, adjusted for inflation. On $1M that's $40k/year. It survived most historical market scenarios over 30 years." },
      { q: "What withdrawal rate is safe for me?", a: "3-4% is the standard range. Early retirees or longer horizons should use 3-3.5%. Higher returns or lower spending extends the runway." },
    ],
    related: ["retirement-calculator", "401k-calculator", "investment-calculator"],
  },
  {
    slug: "moving-cost-calculator",
    title: "Moving Cost Calculator 2026 — Estimate | US Money HQ",
    shortTitle: "Moving Cost Calculator",
    description: "Free moving cost calculator: estimate your move with distance fees, hourly movers, and truck costs.",
    h1: "Moving Cost Calculator",
    sub: "Local or long-distance — rough but real.",
    fields: [
      { key: "distance", label: "Distance (miles)", type: "number", default: 50, min: 0, step: 10, inputMode: "numeric" },
      { key: "hours", label: "Movers' time (hours)", type: "number", default: 4, min: 1, step: 1, inputMode: "numeric" },
      { key: "rate", label: "Hourly rate per mover (USD)", type: "number", default: 50, min: 0, step: 5, inputMode: "numeric" },
      { key: "truck", label: "Truck fee (USD)", type: "number", default: 150, min: 0, step: 25, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = movingCost(Number(v.distance) || 0, Number(v.hours) || 0, Number(v.rate) || 0, Number(v.truck) || 0);
      return [moneyRow("Estimated total", r.total, true), moneyRow("Distance fee", r.distanceFee), moneyRow("Labor (2 movers)", r.labor)];
    },
    note: "Local moves: $300-$600 for a studio, $1,000-$2,500 for a 3-bed home. Long-distance: $2,000-$6,000+. Get 3 quotes before booking.",
    faq: [
      { q: "How much does a local move cost?", a: "Hourly rates of $40-$75 per mover plus a truck fee. A 4-hour 2-mover local move typically lands $400-$700." },
      { q: "How much is a long-distance move?", a: "Cross-country moves run $2,000-$6,000+ depending on weight and distance. Compare binding quotes from at least 3 licensed movers." },
    ],
    related: ["gas-cost-calculator", "budget-calculator", "emergency-fund-calculator"],
  },
  {
    slug: "life-insurance-needs-calculator",
    title: "Life Insurance Needs Calculator 2026 | US Money HQ",
    shortTitle: "Life Insurance Needs Calculator",
    description: "Free life insurance needs calculator: how much coverage you need to replace income, cover debts, and final expenses.",
    h1: "Life Insurance Needs Calculator",
    sub: "Coverage that actually covers.",
    fields: [
      { key: "income", label: "Annual income (USD)", type: "number", default: 75000, min: 0, step: 5000, inputMode: "numeric" },
      { key: "years", label: "Years to cover", type: "number", default: 20, min: 1, max: 40, step: 1, inputMode: "numeric" },
      { key: "debts", label: "Mortgage + debts (USD)", type: "number", default: 250000, min: 0, step: 10000, inputMode: "numeric" },
      { key: "final", label: "Final expenses (USD)", type: "number", default: 15000, min: 0, step: 5000, inputMode: "numeric" },
      { key: "current", label: "Existing coverage (USD)", type: "number", default: 50000, min: 0, step: 10000, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = lifeInsuranceNeeds(Number(v.income) || 0, Number(v.years) || 20, Number(v.debts) || 0, Number(v.final) || 0, Number(v.current) || 0);
      return [moneyRow("Coverage needed", r.needs, true), moneyRow("Income replacement (70%)", r.incomeReplacement), moneyRow("Total needs before existing", r.totalNeeds)];
    },
    note: "Common rule: 10-12x annual income. This calculator is more precise: 70% income replacement + debts + final expenses − existing coverage.",
    faq: [
      { q: "How much life insurance do I need?", a: "10-12x annual income is the standard benchmark. The precise version: 70% of income × years to cover, plus debts and final expenses, minus what you already have." },
      { q: "Term or whole life?", a: "Term insurance is cheap and covers the gap when kids are dependent — the right choice for 90% of families. Whole life costs 10x more and mostly benefits the agent." },
    ],
    related: ["net-worth-calculator", "budget-calculator", "emergency-fund-calculator"],
  },
  {
    slug: "home-remodel-cost-calculator",
    title: "Home Remodel Cost Calculator 2026 | US Money HQ",
    shortTitle: "Home Remodel Cost Calculator",
    description: "Free home remodel cost calculator: budget ranges for kitchen, bath, basement, and whole-home remodels by quality level.",
    h1: "Home Remodel Cost Calculator",
    sub: "Realistic remodel budgets, room by room.",
    fields: [
      { key: "room", label: "Project", type: "select", default: "kitchen", options: [{ value: "kitchen", label: "Kitchen" }, { value: "bath", label: "Bathroom" }, { value: "basement", label: "Basement finish" }, { value: "wholehome", label: "Whole home" }] },
      { key: "sqft", label: "Project size (sq ft)", type: "number", default: 200, min: 10, step: 10, inputMode: "numeric" },
      { key: "quality", label: "Quality", type: "select", default: "mid", options: [{ value: "budget", label: "Budget" }, { value: "mid", label: "Mid-range" }, { value: "luxury", label: "Luxury" }] },
    ],
    compute: (v) => {
      const r = remodelCost(String(v.room) || "kitchen", Number(v.sqft) || 0, String(v.quality) || "mid");
      return [moneyRow("Low estimate", r.low, true), moneyRow("High estimate", r.high), { label: "Per sq ft", value: "$" + r.perSqftLow + "-$" + r.perSqftHigh }];
    },
    note: "National averages, not local quotes. Labor is 40-60% of remodel cost in most markets.",
    faq: [
      { q: "How much does a kitchen remodel cost?", a: "Budget: $100-$150/sq ft, mid-range: $150-$250, luxury: $250+. A typical 200 sq ft mid-range kitchen runs $30k-$50k." },
      { q: "What adds the most value?", a: "Kitchens and baths return 60-80% on resale. Focus on cabinet fronts, countertops, and lighting before splurging on appliances." },
    ],
    related: ["construction-cost-calculator", "concrete-calculator", "paint-calculator"],
  },
  {
    slug: "date-calculator",
    title: "Date Calculator 2026 — Days Between Dates | US Money HQ",
    shortTitle: "Date Calculator",
    description: "Free date calculator: days, weeks, and months between any two dates — for planning, deadlines, and anniversaries.",
    h1: "Date Calculator",
    sub: "Days between any two dates, instantly.",
    fields: [
      { key: "fm", label: "From month", type: "number", default: 1, min: 1, max: 12, step: 1, inputMode: "numeric" },
      { key: "fd", label: "From day", type: "number", default: 1, min: 1, max: 31, step: 1, inputMode: "numeric" },
      { key: "fy", label: "From year", type: "number", default: 2026, min: 1900, max: 2100, step: 1, inputMode: "numeric" },
      { key: "tm", label: "To month", type: "number", default: 12, min: 1, max: 12, step: 1, inputMode: "numeric" },
      { key: "td", label: "To day", type: "number", default: 31, min: 1, max: 31, step: 1, inputMode: "numeric" },
      { key: "ty", label: "To year", type: "number", default: 2026, min: 1900, max: 2100, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = daysBetween(Number(v.fy) || 2026, Number(v.fm) || 1, Number(v.fd) || 1, Number(v.ty) || 2026, Number(v.tm) || 12, Number(v.td) || 31);
      const abs = Math.abs(r.days);
      return [{ label: "Days between", value: String(r.days), highlight: true }, { label: "Weeks", value: (abs / 7).toFixed(1) }, { label: "Months (approx)", value: (abs / 30.44).toFixed(1) }];
    },
    note: "Counts calendar days between the two dates. Negative means the 'to' date is before the 'from' date.",
    faq: [
      { q: "How do I count days between dates?", a: "Subtract the earlier date from the later one. This calculator does it precisely in UTC, so daylight saving doesn't cause off-by-one errors." },
      { q: "How many days until a date?", a: "Set the 'from' date to today and the 'to' date to your target. The result is your countdown in days." },
    ],
    related: ["due-date-calculator", "time-duration-calculator", "age-calculator"],
  },
  {
    slug: "time-duration-calculator",
    title: "Time Duration Calculator 2026 — Hours Between | US Money HQ",
    shortTitle: "Time Duration Calculator",
    description: "Free time duration calculator: hours and minutes between two times, with overnight support.",
    h1: "Time Duration Calculator",
    sub: "How long — from clock time to clock time.",
    fields: [
      { key: "sh", label: "Start hour (0-23)", type: "number", default: 9, min: 0, max: 23, step: 1, inputMode: "numeric" },
      { key: "sm", label: "Start minute", type: "number", default: 0, min: 0, max: 59, step: 1, inputMode: "numeric" },
      { key: "eh", label: "End hour (0-23)", type: "number", default: 17, min: 0, max: 23, step: 1, inputMode: "numeric" },
      { key: "em", label: "End minute", type: "number", default: 30, min: 0, max: 59, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = timeDuration(Number(v.sh) || 0, Number(v.sm) || 0, Number(v.eh) || 0, Number(v.em) || 0);
      return [{ label: "Duration", value: r.hours + " hrs " + r.remMinutes + " min", highlight: true }, { label: "Total minutes", value: String(r.minutes) }];
    },
    note: "If the end time is earlier than the start time, it's treated as overnight (past midnight).",
    faq: [
      { q: "How do I calculate hours between times?", a: "Convert both to minutes, subtract, and convert back. An end time before the start time means the shift crosses midnight." },
      { q: "How many hours is a 9-5 shift?", a: "9:00 AM to 5:00 PM is 8 hours. With a 30-minute lunch, billable hours are 7.5." },
      { q: "How do I calculate hours worked with breaks?", a: "Work out the total elapsed time first, then subtract unpaid break time. 7:30 AM to 5:30 PM is 10 hours; a 1-hour unpaid lunch leaves 9 paid hours. Paid breaks are not subtracted, so check the policy before billing the elapsed total." },
      { q: "Does it work for overnight shifts?", a: "Yes — when the end time is earlier than the start time the result is treated as crossing midnight. 10:00 PM to 6:00 AM returns 8 hours, and 10:30 PM to 6:15 AM returns 7 hours 45 minutes." },
    ],
    related: ["overtime-calculator", "date-calculator", "hourly-to-salary-calculator"],
  },
  {
    slug: "mileage-reimbursement-calculator",
    title: "Mileage Reimbursement Calculator 2026 — 76¢ IRS Rate | US Money HQ",
    shortTitle: "Mileage Reimbursement Calculator",
    description: "Free mileage reimbursement calculator at the current IRS standard rate — 76 cents per mile for business driving from July 1, 2026. Enter your miles for the amount owed.",
    h1: "Mileage Reimbursement Calculator",
    sub: "Miles driven, money owed.",
    fields: [
      { key: "miles", label: "Business miles", type: "number", default: 100, min: 1, step: 10, inputMode: "numeric" },
      { key: "rate", label: "Rate (cents per mile)", type: "number", default: 76, min: 0, max: 200, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = mileageReimbursement(Number(v.miles) || 0, Number(v.rate) || 76);
      return [moneyRow("Reimbursement", r.reimbursement, true), { label: "Per mile", value: "$" + r.perMile.toFixed(2) }];
    },
    note: "The IRS business rate is 76 cents per mile from July 1, 2026 (it was 72.5¢ from January 1 to June 30, 2026, and 70¢ for all of 2025). Medical and moving is 23.5¢; charitable stays 14¢. Expenses are split at the changeover date, so miles driven in each half of 2026 use that half's rate. Employers may reimburse more — the standard rate is a safe-harbor floor, not a cap.",
    faq: [
      { q: "What is the IRS mileage rate for 2026?", a: "76 cents per mile for business driving from July 1, 2026, up from 72.5 cents for January 1 to June 30, 2026. Medical and moving purposes pay 23.5 cents and charitable driving stays at 14 cents. The 2026 rate is up sharply from 70 cents for all of 2025, so a claim built on last year's figure understates what is owed." },
      { q: "What is the mileage rate for the whole of 2026?", a: "There is no single 2026 rate. The IRS changed it mid-year, so 2026 business mileage is claimed at 72.5 cents per mile for miles driven January 1 to June 30 and 76 cents per mile for miles driven July 1 to December 31. Run each half through the calculator separately and add the two figures — averaging the two rates over a full year gives the wrong answer for both halves." },
      { q: "How much does a stale rate cost me?", a: "It scales with distance, because the arithmetic is one multiplication. Claiming 350 miles at 2024's 67 cents pays $234.50 where the current 76 cents pays $266.00 — $31.50 short. On 10,000 miles the same gap is $900. Verify the rate for the date the miles were driven." },
      { q: "Is mileage reimbursement taxable?", a: "No — reimbursements at or below the IRS rate under an accountable plan are tax-free and are not reported as wages. Amounts paid above the standard rate are generally treated as taxable income. Note that a reimbursement from your employer and a deduction on your own return are separate things with separate rules." },
    ],
    related: ["gas-cost-calculator", "overtime-calculator", "hourly-to-salary-calculator"],
  },
  {
    slug: "retirement-age-calculator",
    title: "Retirement Age Calculator 2026 — Social Security FRA | US Money HQ",
    shortTitle: "Retirement Age Calculator",
    description: "Free Social Security retirement age calculator: your full retirement age by birth year, earliest claim, and the reduction at 62.",
    h1: "Retirement Age Calculator",
    sub: "Your FRA, and what claiming early really costs.",
    fields: [
      { key: "birth", label: "Birth year", type: "number", default: 1980, min: 1943, max: 2005, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const r = retirementAge(Number(v.birth) || 1980);
      return [{ label: "Full retirement age", value: r.fraLabel, highlight: true }, { label: "Claim at 62: reduction", value: "-" + r.reductionPct.toFixed(1) + "%" }, { label: "Claim at 70: increase", value: "+" + (r.fraMonths <= 66 * 12 ? "24" : "30") + "% (approx)" }, { label: "Earliest / latest", value: "62 / 70" }];
    },
    note: "Full retirement age is 66 for those born 1943-1954, rising 2 months per year to 67 for 1960+. Delaying past FRA adds 8% per year (24-32% total).",
    faq: [
      { q: "What is my full retirement age?", a: "Born 1943-1954: 66. Born 1955-1959: 66 plus 2 months per year. Born 1960+: 67. This calculator gives your exact age." },
      { q: "Should I claim Social Security at 62?", a: "Claiming at 62 locks in a permanent 25-30% reduction. If you expect to live past your late 70s, waiting to 70 usually wins. The break-even is around age 80." },
    ],
    related: ["social-security-calculator", "retirement-calculator", "rmd-calculator"],
  },
  {
    slug: "break-even-calculator",
    title: "Break-Even Calculator 2026 — Units Needed | US Money HQ",
    shortTitle: "Break-Even Calculator",
    description: "Free break-even calculator: how many units you must sell to cover fixed costs, with contribution margin.",
    h1: "Break-Even Calculator",
    sub: "The sales number that makes you profitable.",
    fields: [
      { key: "fixed", label: "Fixed costs (USD)", type: "number", default: 50000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "price", label: "Price per unit (USD)", type: "number", default: 25, min: 0.01, step: 0.5, inputMode: "decimal" },
      { key: "variable", label: "Variable cost per unit (USD)", type: "number", default: 10, min: 0, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = breakEven(Number(v.fixed) || 0, Number(v.price) || 0, Number(v.variable) || 0);
      return [{ label: "Units to break even", value: String(r.units), highlight: true }, { label: "Contribution per unit", value: "$" + r.contributionPerUnit.toFixed(2) }, moneyRow("Revenue at break-even", r.revenueAtBreakEven)];
    },
    note: "Break-even units = fixed costs ÷ (price − variable cost). Every unit beyond that is pure profit (minus taxes).",
    faq: [
      { q: "What is contribution margin?", a: "Price minus variable cost — what each sale contributes to covering fixed costs. $25 price, $10 variable cost = $15 contribution per unit." },
      { q: "How do I lower my break-even?", a: "Cut fixed costs, raise prices, or reduce variable costs. Each $1 of contribution margin improvement cuts break-even units proportionally." },
    ],
    related: ["roi-calculator", "markup-calculator", "margin-calculator"],
  },
  {
    slug: "take-home-pay-calculator",
    title: "Take-Home Pay Calculator 2026 — After Taxes by State | US Money HQ",
    shortTitle: "Take-Home Pay Calculator",
    description: "Free take-home pay calculator: convert gross salary to net pay after federal, FICA, and state taxes. 2026 tax year, all 50 states.",
    h1: "Take-Home Pay Calculator",
    sub: "Your gross salary, minus federal, FICA, and state — what actually hits your bank.",
    fields: [
      { key: "salary", label: "Gross annual salary (USD)", type: "number", default: 75000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "filing", label: "Filing status", type: "select", default: "single", options: [{ value: "single", label: "Single" }, { value: "married", label: "Married filing jointly" }] },
      { key: "state", label: "State", type: "select", default: "TX", options: [{ value: "TX", label: "Texas (no state tax)" }, { value: "CA", label: "California" }, { value: "NY", label: "New York" }, { value: "FL", label: "Florida (no state tax)" }, { value: "WA", label: "Washington (no state tax)" }] },
    ],
    compute: (v) => {
      const salary = Number(v.salary) || 0;
      const filing = String(v.filing || "single") as "single" | "married";
      const st = String(v.state || "TX");
      const fed = federalTax(salary, filing).tax;
      const fi = fica(salary).total;
      const sTax = stateTax(salary, st, filing).tax;
      const net = Math.max(0, salary - fed - fi - sTax);
      return [
        moneyRow("Gross salary", salary),
        moneyRow("Federal tax", fed),
        moneyRow("FICA (SS + Medicare)", fi),
        moneyRow("State tax", sTax),
        moneyRow("Take-home pay / year", net, true),
        moneyRow("Take-home pay / month", net / 12),
        moneyRow("Take-home pay / biweekly", net / 26),
      ];
    },
    note: "Uses 2026 federal brackets, standard deduction, and state income tax assumptions. Local taxes (NYC, etc.) not included.",
    faq: [
      { q: "What is the difference between gross and take-home pay?", a: "Gross pay is your salary before deductions. Take-home (net) pay is what remains after federal income tax, FICA, state tax, and any pre-tax benefits." },
      { q: "Why does take-home vary by state?", a: "Seven states have no income tax (TX, FL, WA, NV, SD, TN, WY), while CA and NY add significant state tax on top of federal." },
      { q: "Does filing jointly change take-home pay?", a: "Yes — married filing jointly has wider tax brackets, so two earners filing jointly often keep more than two singles filing separately." },
    ],
    related: ["salary-after-tax-calculator", "paycheck-calculator", "tax-calculator"],
  },
  {
    slug: "personal-loan-calculator",
    title: "Personal Loan Calculator 2026 — Monthly Payment | US Money HQ",
    shortTitle: "Personal Loan Calculator",
    description: "Free personal loan calculator: monthly payment, total interest, and cost for loans of any amount and term.",
    h1: "Personal Loan Calculator",
    sub: "What a personal loan really costs — payment, interest, and total.",
    fields: [
      { key: "amount", label: "Loan amount (USD)", type: "number", default: 10000, min: 500, step: 500, inputMode: "numeric" },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 11.5, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "term", label: "Loan term (months)", type: "select", default: 36, options: [{ value: 12, label: "12 months" }, { value: 24, label: "24 months" }, { value: 36, label: "36 months" }, { value: 48, label: "48 months" }, { value: 60, label: "60 months" }] },
    ],
    compute: (v) => {
      const amount = Number(v.amount) || 0;
      const rate = Number(v.rate) || 0;
      const term = Number(v.term) || 36;
      const payment = monthlyPaymentSafe(amount, rate, term);
      return [
        moneyRow("Loan amount", amount),
        moneyRow("Monthly payment", payment, true),
        moneyRow("Total interest", Math.max(0, payment * term - amount)),
        moneyRow("Total cost", payment * term),
      ];
    },
    note: "Personal loan APRs vary widely by credit (roughly 6-36%). The rate you qualify for depends on your credit score and lender.",
    faq: [
      { q: "What is a good personal loan rate in 2026?", a: "Excellent credit can see 6-10% APR; good credit 10-18%; fair credit 18-30%+. Compare offers before accepting." },
      { q: "Should I use a personal loan to consolidate debt?", a: "If the personal loan APR is lower than your credit card rates, consolidation can save interest — but only if you stop using the cards." },
      { q: "How long should a personal loan term be?", a: "Shortest term you can afford. A 36-month loan at 11.5% on $10k costs ~$1,860 interest; 60 months costs ~$3,160." },
    ],
    related: ["loan-calculator", "debt-payoff-calculator", "credit-card-payoff-calculator"],
  },
  {
    slug: "self-employment-tax-calculator",
    title: "Self-Employment Tax Calculator 2026 — How Much You Owe | US Money HQ",
    shortTitle: "Self-Employment Tax Calculator",
    description: "Free self-employed tax calculator: 15.3% Social Security + Medicare on net profit, the 92.35% base, the half-SE-tax deduction and the federal impact.",
    h1: "Self-Employment Tax Calculator",
    sub: "The 15.3% SE tax, the deduction, and what it means for your bottom line.",
    fields: [
      { key: "income", label: "Net self-employment income (USD)", type: "number", default: 80000, min: 0, step: 1000, inputMode: "numeric" },
      { key: "filing", label: "Filing status", type: "select", default: "single", options: [{ value: "single", label: "Single" }, { value: "married", label: "Married filing jointly" }] },
    ],
    compute: (v) => {
      const income = Number(v.income) || 0;
      const filing = String(v.filing || "single") as "single" | "married";
      const netEarnings = income * 0.9235;
      const ss = Math.min(netEarnings, SS_WAGE_BASE) * 0.124;
      const medicare = netEarnings * 0.029;
      const seTax = ss + medicare;
      const halfDeduction = seTax / 2;
      const fed = federalTax(income - halfDeduction, filing).tax;
      return [
        moneyRow("Net earnings (92.35%)", netEarnings),
        moneyRow("Social Security (12.4%)", ss),
        moneyRow("Medicare (2.9%)", medicare),
        moneyRow("Total SE tax", seTax, true),
        moneyRow("Deduction for SE tax (50%)", halfDeduction),
        moneyRow("Estimated federal income tax", fed),
        moneyRow("Combined federal + SE", fed + seTax),
      ];
    },
    note: `2026 figures. Social Security wage base $184,500. Half your SE tax is deductible above the line. State taxes not included.`,
    faq: [
      { q: "What is self-employment tax?", a: "The employer + employee share of Social Security and Medicare: 12.4% + 2.9% = 15.3% of net earnings, applied to 92.35% of your profit." },
      { q: "Can I deduct half my self-employment tax?", a: "Yes — half of the SE tax is an above-the-line deduction that lowers your federal income tax, though it does not reduce the SE tax itself." },
      { q: "Do I need to pay quarterly estimated taxes?", a: "If you expect to owe $1,000+ in tax, the IRS expects quarterly payments. Missing them can trigger underpayment penalties." },
      { q: "How much does the half self-employment tax deduction actually save?", a: "It reduces taxable income, not the SE tax itself. On $80,000 of net profit the SE tax is about $11,304, half is $5,652, and that deduction cuts federal income tax by roughly $1,243 at 2026 single rates. Retirement contributions and the QBI deduction stack on top and are not modelled here." },
      { q: "Is the tax charged on gross or net income?", a: "On net profit, and then only on 92.35% of it — the missing 7.65% reflects the employer half being deductible. That is why the real burden works out to about 14.13% of profit rather than the headline 15.3%." },
    ],
    related: ["tax-calculator", "take-home-pay-calculator", "tax-bracket-calculator"],
  },
  {
    slug: "fha-mortgage-calculator",
    title: "FHA Mortgage Calculator 2026 — With MIP | US Money HQ",
    shortTitle: "FHA Mortgage Calculator",
    description: "Free FHA loan calculator: monthly payment including FHA MIP (1.75% upfront + annual), with 3.5% down scenarios.",
    h1: "FHA Mortgage Calculator",
    sub: "FHA loans with 3.5% down — see the true payment including mortgage insurance.",
    fields: [
      { key: "price", label: "Home price (USD)", type: "number", default: 300000, min: 10000, step: 10000, inputMode: "numeric" },
      { key: "downPct", label: "Down payment %", type: "select", default: 3.5, options: [{ value: 3.5, label: "3.5% (minimum)" }, { value: 5, label: "5%" }, { value: 10, label: "10%" }, { value: 15, label: "15%" }, { value: 20, label: "20%" }] },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 6.8, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "term", label: "Term (years)", type: "select", default: 30, options: [{ value: 30, label: "30 years" }, { value: 15, label: "15 years" }] },
    ],
    compute: (v) => {
      const price = Number(v.price) || 0;
      const downPct = Number(v.downPct) || 3.5;
      const rate = Number(v.rate) || 0;
      const years = Number(v.term) || 30;
      const down = price * downPct / 100;
      const base = price - down;
      const upfrontMip = base * 0.0175;
      const loanWithMip = base + upfrontMip;
      const payment = monthlyPaymentSafe(loanWithMip, rate, years * 12);
      const annualMip = base * 0.0055 / 12; // 0.55% annual on base for >5% down; ~0.55% typical
      const totalPayment = payment + annualMip;
      return [
        moneyRow("Down payment (" + downPct + "%)", down),
        moneyRow("Base loan amount", base),
        moneyRow("Upfront MIP (1.75%)", upfrontMip),
        moneyRow("Principal + interest", payment),
        moneyRow("Annual MIP (monthly)", annualMip),
        moneyRow("Total monthly payment (P+I+MIP)", totalPayment, true),
      ];
    },
    note: "Estimate only. FHA requires 3.5% minimum down with 580+ credit. MIP is 1.75% upfront (financed) plus ~0.55% annual for the life of most loans. Property tax and insurance not included.",
    faq: [
      { q: "What credit score do I need for an FHA loan?", a: "580+ for the 3.5% down option; 500-579 requires 10% down. Most FHA lenders want 620+ in practice." },
      { q: "How long do you pay FHA mortgage insurance?", a: "For loans with less than 10% down, MIP lasts the life of the loan. With 10%+ down, it drops off after 11 years." },
      { q: "Is FHA cheaper than conventional?", a: "FHA helps with lower down payments and credit, but the lifetime MIP often makes conventional (with PMI that drops at 20% equity) cheaper long-term." },
    ],
    related: ["mortgage-calculator", "va-mortgage-calculator", "pmi-calculator"],
  },
  {
    slug: "va-mortgage-calculator",
    title: "VA Mortgage Calculator 2026 — No PMI, No Down Payment | US Money HQ",
    shortTitle: "VA Mortgage Calculator",
    description: "Free VA loan calculator: zero-down payment options and the VA funding fee explained, with no PMI.",
    h1: "VA Mortgage Calculator",
    sub: "The veteran home loan — zero down, no PMI, and the funding fee.",
    fields: [
      { key: "price", label: "Home price (USD)", type: "number", default: 350000, min: 10000, step: 10000, inputMode: "numeric" },
      { key: "downPct", label: "Down payment %", type: "select", default: 0, options: [{ value: 0, label: "0% (full entitlement)" }, { value: 5, label: "5%" }, { value: 10, label: "10%" }, { value: 20, label: "20%" }] },
      { key: "rate", label: "Interest rate (annual %)", type: "number", default: 6.4, min: 0, step: 0.1, inputMode: "decimal" },
      { key: "firstUse", label: "Funding fee", type: "select", default: "first", options: [{ value: "first", label: "First use (0% down): 2.15%" }, { value: "later", label: "Subsequent use (0% down): 3.3%" }] },
    ],
    compute: (v) => {
      const price = Number(v.price) || 0;
      const downPct = Number(v.downPct) || 0;
      const rate = Number(v.rate) || 0;
      const first = String(v.firstUse || "first") === "first";
      const down = price * downPct / 100;
      const base = price - down;
      const feePct = first ? 0.0215 : 0.033;
      const fundingFee = base * feePct;
      const payment = monthlyPaymentSafe(base + fundingFee, rate, 360);
      return [
        moneyRow("Down payment", down),
        moneyRow("Base loan", base),
        moneyRow("VA funding fee (" + (first ? "2.15" : "3.3") + "%)", fundingFee),
        moneyRow("Monthly payment (P+I)", payment, true),
        { label: "PMI required", value: "No — VA loans never require PMI" },
      ];
    },
    note: "Estimate only. The VA funding fee is waived for veterans with service-connected disabilities (10%+). Property tax and insurance not included.",
    faq: [
      { q: "Do VA loans require a down payment?", a: "No — eligible veterans can buy with 0% down up to their entitlement limit. That is the VA loan's biggest advantage." },
      { q: "What is the VA funding fee?", a: "A one-time fee (2.15% first use at 0% down) that offsets program cost. It can be financed into the loan. Disabled veterans are exempt." },
      { q: "Is there PMI on a VA loan?", a: "Never. VA loans have no monthly mortgage insurance, which is a major saving vs FHA or conventional sub-20%-down loans." },
    ],
    related: ["mortgage-calculator", "fha-mortgage-calculator", "home-affordability-calculator"],
  },
  {
    slug: "401k-contribution-calculator",
    title: "401(k) Contribution Calculator 2026 — Limits & Match | US Money HQ",
    shortTitle: "401(k) Contribution Calculator",
    description: "Free 401(k) contribution calculator: elective deferral limits, employer match, and projected balance at retirement.",
    h1: "401(k) Contribution Calculator",
    sub: "How much to contribute, what the match adds, and where you land at 65.",
    fields: [
      { key: "salary", label: "Annual salary (USD)", type: "number", default: 90000, min: 0, step: 5000, inputMode: "numeric" },
      { key: "pct", label: "Your contribution %", type: "number", default: 8, min: 0, max: 100, step: 1, inputMode: "numeric" },
      { key: "matchPct", label: "Employer match % (e.g. 4)", type: "number", default: 4, min: 0, max: 20, step: 0.5, inputMode: "decimal" },
      { key: "current", label: "Current balance (USD)", type: "number", default: 20000, min: 0, step: 5000, inputMode: "numeric" },
      { key: "age", label: "Your age", type: "number", default: 35, min: 18, max: 70, step: 1, inputMode: "numeric" },
    ],
    compute: (v) => {
      const salary = Number(v.salary) || 0;
      const pct = Number(v.pct) || 0;
      const matchPct = Number(v.matchPct) || 0;
      const current = Number(v.current) || 0;
      const age = Number(v.age) || 35;
      const yourContribution = Math.min(salary * pct / 100, 24500); // 2026 elective deferral limit (under 50)
      const match = Math.min(salary * matchPct / 100, yourContribution);
      const years = Math.max(0, 65 - age);
      const monthly = (yourContribution + match) / 12;
      let balance = current;
      const r = 0.07 / 12;
      for (let m = 0; m < years * 12; m++) balance = balance * (1 + r) + monthly;
      return [
        moneyRow("Your annual contribution", yourContribution),
        moneyRow("Employer match (annual)", match),
        moneyRow("Total annual (you + match)", yourContribution + match),
        { label: "Contribution rate of salary", value: ((yourContribution + match) / salary * 100).toFixed(1) + "%" },
        moneyRow("Projected balance at 65", balance, true),
      ];
    },
    note: `2026 elective deferral limit $24,500 (under 50), $32,500 (50+, incl. $8,000 catch-up). Assumes 7% annual return. Your employer match structure may differ.`,
    faq: [
      { q: "What is the 2026 401(k) contribution limit?", a: "The elective deferral limit is $24,500 for under-50s, plus an $8,000 catch-up for 50+, for a $32,500 total. Employer matches do not count toward this limit." },
      { q: "How much should I contribute to get the full match?", a: "At minimum, contribute enough to capture the full employer match — it is free money. If the match is 4% of salary, contribute at least 4%." },
      { q: "What is the max total contribution including employer match?", a: "The combined limit (you + employer) is $72,000 for 2026 (or $80,000 with the age-50 catch-up). High earners should watch this cap." },
      { q: "Should I choose Roth or traditional 401(k) contributions?", a: "Traditional deferrals come out pre-tax and cut your taxable income now; you pay tax on withdrawal. Roth deferrals are made with after-tax dollars and qualified withdrawals are tax-free — and since 2024 designated Roth accounts in a 401(k) have no required minimum distributions. The deciding factor is your tax rate now versus in retirement: Roth tends to win early in a career or in a year with unusually low income; traditional tends to win at peak earnings or if you expect to retire somewhere with no income tax. The $24,500 elective deferral limit covers your Roth and traditional contributions COMBINED, not each — and it does not include the employer match." },
      { q: "How much is that per paycheck?", a: "The calculator returns annual figures, so divide by your pay periods. On the default $90,000 salary at 8%, your $7,200 deferral is $276.92 per biweekly check (26 pays), $300 semimonthly (24) or $600 monthly (12) — and the 4% match adds $3,600 a year, another $138.46 on each biweekly deposit. Because deferrals come out pre-tax, $100 more deferred reduces your take-home by less than $100; the exact figure is $100 minus your marginal rate times $100. One planning catch: the annual deferral limit caps total contributions, so at a high percentage your deferrals stop once you reach it — ask whether your plan offers a true-up, or you can lose part of the match." },
    ],
    related: ["401k-calculator", "retirement-calculator", "compound-interest-calculator"],
  },

  {
    slug: "high-yield-savings-calculator",
    title: "High-Yield Savings Calculator 2026 — HYSA vs National Average APY | US Money HQ",
    shortTitle: "High-Yield Savings",
    description: "Compare a high-yield savings account against the national average APY. Year-by-year growth, extra interest earned, and how monthly contributions compound.",
    h1: "High-Yield Savings Calculator",
    sub: "Compare high-yield savings growth with the national-average bank rate, year by year.",
    fields: [
      { key: "initial", label: "Initial deposit (USD)", type: "number", default: 10000, min: 0, step: 500, inputMode: "numeric" },
      { key: "monthly", label: "Monthly contribution (USD)", type: "number", default: 300, min: 0, step: 50, inputMode: "numeric" },
      { key: "apy", label: "High-yield APY (%)", type: "number", default: 4.5, min: 0, step: 0.05, inputMode: "decimal" },
      { key: "avgApy", label: "National average APY (%)", type: "number", default: 0.45, min: 0, step: 0.05, inputMode: "decimal" },
      { key: "years", label: "Term (years)", type: "select", default: 5, options: [
          { value: 1, label: "1 year" },
          { value: 3, label: "3 years" },
          { value: 5, label: "5 years" },
          { value: 10, label: "10 years" },
          { value: 20, label: "20 years" },
          { value: 30, label: "30 years" },
        ] },
    ],
    compute: (v) => {
      const y = Number(v.years) || 5;
      const r = hysaCompare(Number(v.initial) || 0, Number(v.monthly) || 0, Number(v.apy) || 0, Number(v.avgApy) || 0, y);
      return [
        moneyRow("HYSA balance", r.hysaBalance, true),
        moneyRow("National-average bank balance", r.bankBalance),
        moneyRow("Extra interest earned with HYSA", r.extraInterest, true),
        moneyRow("Total contributions", r.contributed),
        moneyRow("HYSA interest", r.hysaInterest),
        moneyRow("Bank interest", r.bankInterest),
      ];
    },
    note: "APY already includes the effect of compounding, so the quoted APY - not the compounding frequency - is the number to compare. Contributions are added at month end; the rate is held constant. FDIC insurance covers up to $250,000 per depositor, per insured bank, per ownership category.",
    faq: [
      { q: "Should I compare APY or interest rate?", a: "APY. It is the effective annual yield after compounding, which is why regulators require banks to quote it. A 4.50% APY account beats a 4.40% APY account whatever the compounding frequency." },
      { q: "Is HYSA interest taxable?", a: "Yes. Interest is ordinary income and the bank reports it on Form 1099-INT once it exceeds $10 for the year (irs.gov). There is no early-withdrawal penalty, unlike a CD." },
      { q: "Is a high-yield savings account FDIC insured?", a: "Accounts at an FDIC-insured bank are covered up to $250,000 per depositor, per bank, per ownership category (fdic.gov). Verify the bank is FDIC insured before you deposit." },
      { q: "Why is the national average only about 0.45%?", a: "The published national average blends large branch networks paying close to zero with online accounts paying much more. What you are actually offered depends on the specific bank." },
      { q: "Does the compounding frequency change the result?", a: "Not when you compare APY. If two accounts quote the same APY, daily and monthly compounding produce the same annual return." },
    ],
    related: ["cd-calculator", "compound-interest-calculator", "savings-goal-calculator", "inflation-calculator"],
  },
  {
    slug: "debt-avalanche-vs-snowball",
    title: "Debt Avalanche vs Snowball Calculator 2026 — Interest Saved | US Money HQ",
    shortTitle: "Avalanche vs Snowball",
    description: "Compare the debt avalanche and debt snowball methods side by side: total interest paid, months to payoff, and the first debt cleared.",
    h1: "Debt Avalanche vs Snowball Calculator",
    sub: "Run the same debts through both payoff strategies and see the exact difference.",
    fields: [
      { key: "extra", label: "Extra monthly payment (USD)", type: "number", default: 200, min: 0, step: 25, inputMode: "numeric" },
    ],
    compute: (v) => {
      const extra = Number(v.extra) || 0;
      const c = compareDebtStrategies(EXAMPLE_DEBTS, extra);
      const row = (label: string, value: string, highlight = false) => ({ label, value, highlight });
      return [
        row("Avalanche - total interest", money(c.avalanche.totalInterest), true),
        row("Avalanche - months to payoff", `${c.avalanche.months} months`),
        row("Snowball - total interest", money(c.snowball.totalInterest), true),
        row("Snowball - months to payoff", `${c.snowball.months} months`),
        row("Interest saved with avalanche", money(c.interestSaved), true),
        row("Debt cleared first", c.avalanche.firstCleared ? `${c.avalanche.firstCleared.name} (month ${c.avalanche.firstCleared.month})` : "-"),
      ];
    },
    note: "Uses a three-debt example: $6,000 credit card at 24.99% APR ($150 minimum), $12,000 personal loan at 11.5% ($300 minimum), $18,000 auto loan at 6.9% ($420 minimum). Interest accrues monthly at APR/12; every active debt gets its minimum; the extra goes to the highest-APR debt (avalanche) or the lowest balance (snowball). Edit the debts in the table below to run your own numbers.",
    faq: [
      { q: "What is the difference between avalanche and snowball?", a: "Both pay minimums on every debt and throw all spare money at one target. Avalanche targets the highest interest rate; snowball targets the smallest balance. Avalanche costs less interest; snowball clears the first debt sooner." },
      { q: "Which method saves more money?", a: "Avalanche, whenever the highest-rate debt is not also the smallest. The calculator shows the exact dollar gap for your balances and rates." },
      { q: "Is snowball ever the better choice?", a: "It can be, for motivation. Clearing a debt quickly gives some people the momentum to keep going. That is a behavioral judgment; the interest cost is measurable and usually modest on small balances." },
      { q: "Where can I get help with debt?", a: "The Consumer Financial Protection Bureau (consumerfinance.gov) publishes debt-repayment and credit-counseling resources for US households, including what to ask a credit counselor." },
      { q: "Do I need to pay the minimums?", a: "Yes. Missing a minimum payment triggers late fees and can raise the APR on that card. Both strategies assume every minimum is paid first." },
    ],
    related: ["debt-payoff-calculator", "debt-snowball-calculator", "credit-card-payoff-calculator", "dti-calculator"],
  },
  {
    slug: "roth-ira-vs-401k-calculator",
    title: "Roth IRA vs 401(k) Calculator 2026 — After-Tax Comparison | US Money HQ",
    shortTitle: "Roth vs 401(k)",
    description: "Compare a Roth IRA with a traditional 401(k) after tax: employer match, upfront tax break, and after-tax retirement balances.",
    h1: "Roth IRA vs 401(k) Calculator",
    sub: "Project your after-tax retirement wealth under each account type.",
    fields: [
      { key: "age", label: "Current age", type: "number", default: 30, min: 18, max: 75, step: 1, inputMode: "numeric" },
      { key: "retireAge", label: "Retirement age", type: "number", default: 65, min: 30, max: 85, step: 1, inputMode: "numeric" },
      { key: "contrib", label: "Annual contribution (USD)", type: "number", default: 7500, min: 0, step: 500, inputMode: "numeric" },
      { key: "matchPct", label: "Employer 401(k) match (% of your contribution)", type: "number", default: 50, min: 0, max: 200, step: 5, inputMode: "numeric" },
      { key: "curRate", label: "Current marginal federal tax rate (%)", type: "number", default: 22, min: 0, max: 45, step: 1, inputMode: "numeric" },
      { key: "retRate", label: "Expected retirement tax rate (%)", type: "number", default: 22, min: 0, max: 45, step: 1, inputMode: "numeric" },
      { key: "retPct", label: "Expected annual return (%)", type: "number", default: 7, min: 0, max: 15, step: 0.5, inputMode: "decimal" },
    ],
    compute: (v) => {
      const r = rothVs401k(
        Number(v.age) || 30, Number(v.retireAge) || 65, Number(v.contrib) || 0,
        Number(v.matchPct) || 0, Number(v.curRate) || 0, Number(v.retRate) || 0, Number(v.retPct) || 0
      );
      return [
        moneyRow("Roth IRA - after-tax value", r.rothAfterTax, true),
        moneyRow("Traditional 401(k) - after-tax value", r.tradAfterTax, true),
        moneyRow("401(k) balance before tax", r.tradBalance),
        moneyRow("Employer match (total)", r.employerMatchTotal),
        moneyRow("Upfront tax break (per year)", r.upfrontTaxBreakYear),
        moneyRow("Total upfront tax break", r.upfrontTaxBreakTotal),
        { label: "Net winner (after-tax)", value: r.winner === "Tie" ? "Tie" : `${r.winner} by ${money(r.difference)}`, highlight: true },
      ];
    },
    note: "The 401(k) includes an employer match equal to the stated percentage of the employee contribution. Contributions are added at year end and grow at the expected return. Retirement withdrawals from the traditional account are taxed at the expected retirement rate; Roth withdrawals are tax-free. 2026 IRS limits: $24,500 employee 401(k) deferral and $7,500 IRA contribution, plus catch-up for age 50+ (irs.gov).",
    faq: [
      { q: "What are the 2026 IRA and 401(k) limits?", a: "For 2026 the IRS allows $24,500 in employee 401(k) deferrals and $7,500 in IRA contributions, with catch-up contributions for those 50 and older (irs.gov)." },
      { q: "Does employer match make the 401(k) better?", a: "Often yes, because a match is compensation you only receive by contributing. Run the numbers: the match is included in the 401(k) total here." },
      { q: "When does the Roth IRA phase-out apply?", a: "Roth IRA eligibility phases out at higher incomes. The IRS publication on Roth IRAs (irs.gov) lists the current thresholds; above them you can still contribute to a traditional IRA and convert." },
      { q: "Is a 401(k) contribution taxed today?", a: "Traditional 401(k) contributions reduce current taxable income - that is the upfront tax break shown. Roth IRA contributions are made with after-tax dollars and are not taxed at withdrawal." },
      { q: "What does expected retirement tax rate mean?", a: "It is the marginal rate you expect on withdrawals from a traditional account. If your income will be lower in retirement, the rate may be lower than today's." },
    ],
    related: ["401k-calculator", "401k-contribution-calculator", "retirement-calculator", "rmd-calculator"],
  },

];

// Planned tools — render automatically via pages/[tool].js once added to TOOLS.
// No tools in the pipeline — every planned tool shipped. Add future slugs here when scoping new ones.
export const FUTURE_TOOLS: string[] = [];

export function getTool(slug: string): ToolDef | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function allToolSlugs(): string[] {
  return TOOLS.map((t) => t.slug);
}

// Internal helpers (kept private to avoid import cycles)
function monthlyPaymentSafe(principal: number, ratePct: number, termMonths: number): number {
  if (principal <= 0 || termMonths <= 0) return 0;
  if (ratePct === 0) return principal / termMonths;
  const r = ratePct / 100 / 12;
  const p = Math.pow(1 + r, termMonths);
  return (principal * r * p) / (p - 1);
}

function amortSafe(principal: number, ratePct: number, termMonths: number): { interest: number }[] {
  const payment = monthlyPaymentSafe(principal, ratePct, termMonths);
  const r = ratePct / 100 / 12;
  let balance = principal;
  const rows: { interest: number }[] = [];
  for (let m = 1; m <= termMonths; m++) {
    const interest = balance * r;
    balance = Math.max(0, balance - (payment - interest));
    rows.push({ interest });
  }
  return rows;
}
