// scripts/pin_data.mjs — compute every number used on the Pinterest pins from the
// SAME engine the live calculators run (lib/calc.ts). Nothing on a pin is typed
// by hand: if the engine changes, the pins regenerate with the new numbers.
//
//   node scripts/pin_data.mjs  ->  marketing/pinterest/pin_data.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  federalTax, fica, stateTax, STD_DEDUCTION, SS_WAGE_BASE, TAX_YEAR,
  hysaCompare, cdMaturity, compoundInterest, emergencyFund, budgetSplit,
  compareDebtStrategies, creditCardMinPayment, debtPayoff,
  homeAffordability, pmiCalculator, closingCosts, monthlyPayment,
  rothVs401k, capitalGains, socialSecurityEstimate,
  LTCG_ZERO_MAX, LTCG_FIFTEEN_MAX,
} from "../lib/calc.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "marketing", "pinterest", "pin_data.json");
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const r2 = (n) => Math.round(n);

// 1 — IRS 2026 brackets
const brackets = [
  { rate: "10%", upTo: 12400 }, { rate: "12%", upTo: 50400 }, { rate: "22%", upTo: 105700 },
  { rate: "24%", upTo: 201775 }, { rate: "32%", upTo: 256225 }, { rate: "35%", upTo: 640600 },
  { rate: "37%", upTo: null },
];

// 2 — $100k take-home in four states
const NET_STATES = ["TX", "FL", "CA", "NY", "NJ"].map((abbr) => {
  const fed = federalTax(100000, "single").tax;
  const fi = fica(100000, "single").total;
  const st = stateTax(100000, abbr, "single").tax;
  return { abbr, stateTax: r2(st), net: r2(100000 - fed - fi - st) };
});

// 3 — paycheck split at 65k / 120k
const split = [65000, 120000].map((s) => {
  const fed = federalTax(s, "single").tax;
  const fi = fica(s, "single").total;
  return { salary: s, fed: r2(fed), fica: r2(fi), net: r2(s - fed - fi) };
});

// 4 — paycheck calculator (75k TX biweekly)
const pc = (() => {
  const s = 75000;
  const fed = federalTax(s, "single").tax;
  const fi = fica(s, "single").total;
  const net = s - fed - fi;
  return { salary: s, fed: r2(fed), fica: r2(fi), net: r2(net), perCheck: r2(net / 26) };
})();

// 5 — HYSA 4.50% vs 0.45% over 10 years, $10k start + $200/mo
const hysa = hysaCompare(10000, 200, 4.5, 0.45, 10);

// 6 — $25,000 one year: HYSA 4.00 / CD 4.50 / T-bill 4.30
const cd = cdMaturity(25000, 4.5, 12);
const tb = cdMaturity(25000, 4.3, 12);
const hy = compoundInterest(25000, 4.0, 1, 12, 0);

// 7 — emergency fund at $4,000 essentials
const ef = [3, 6, 9].map((m) => ({ months: m, target: emergencyFund(4000, m).target }));

// 8 — avalanche vs snowball, $25,000 across 4 debts, $150 extra
const DEBTS = [
  { name: "Credit card", balance: 9000, apr: 24.99, min: 180 },
  { name: "Store card", balance: 4000, apr: 26.99, min: 100 },
  { name: "Personal loan", balance: 6500, apr: 11.5, min: 150 },
  { name: "Auto loan", balance: 5500, apr: 6.9, min: 125 },
];
const cmp = compareDebtStrategies(DEBTS, 150);

// 9 — 24.99% APR minimum payment trap
const minPay = [5000, 10000, 20000].map((b) => ({ balance: b, ...creditCardMinPayment(b, 24.99) }));
const fixedPay = debtPayoff(9000, 24.99, 300);

// 10 — 50/30/20 on three salaries (single, TX, no state tax)
const budget = [55000, 85000, 140000].map((g) => {
  const fed = federalTax(g, "single").tax;
  const fi = fica(g, "single").total;
  const m = (g - fed - fi) / 12;
  const s = budgetSplit(m);
  return { gross: g, netMonthly: r2(m), needs: r2(s.needs), wants: r2(s.wants), savings: r2(s.savings) };
});

// 11 — house affordability at 3 incomes
const afford = [90000, 150000, 220000].map((inc) => {
  const a = homeAffordability(inc, 500, 25000, 6.5, 30);
  return { income: inc, price: r2(a.maxPrice), payment: r2(a.monthlyPayment), budget: r2(a.housingBudget) };
});

// 12 — PMI and closing costs on $400,000
const PRICE = 400000;
const pmi10 = pmiCalculator(PRICE, 10, 6.5, 30);
const pmi5 = pmiCalculator(PRICE, 5, 6.5, 30);
const cc = closingCosts(PRICE, 3);
const pi400 = monthlyPayment(PRICE * 0.9, 6.5, 360);

// 13 — Roth vs 401(k)
const roth = rothVs401k(30, 65, 12000, 50, 24, 22, 7);

// 14 — capital gains 2026
const cgLong = capitalGains(50000, 60000, "long");
const cgShort = capitalGains(50000, 60000, "short");

// 15 — Social Security at 62 / 67 / 70
const ss = [62, 67, 70].map((age) => {
  const s = socialSecurityEstimate(40, age, 90000);
  return { age, monthly: s.monthly, annual: s.annual, factor: s.factor, breakEvenAge: s.breakEvenAge };
});

const data = {
  generatedAt: new Date().toISOString().slice(0, 10),
  taxYear: TAX_YEAR,
  std: { single: STD_DEDUCTION.single, married: STD_DEDUCTION.married, hoh: 24150 },
  ssWageBase: SS_WAGE_BASE,
  brackets,
  netStates: NET_STATES,
  split,
  paycheck: pc,
  hysa: {
    hysaBalance: r2(hysa.hysaBalance), bankBalance: r2(hysa.bankBalance),
    extraInterest: r2(hysa.extraInterest), contributed: r2(hysa.contributed),
  },
  cashOneYear: { hysa: r2(hy.futureValue), cd: r2(cd.maturity), tbill: r2(tb.maturity) },
  emergency: ef,
  debt: {
    total: DEBTS.reduce((s, d) => s + d.balance, 0),
    avalancheInterest: r2(cmp.avalanche.totalInterest), snowballInterest: r2(cmp.snowball.totalInterest),
    avalancheMonths: cmp.avalanche.months, snowballMonths: cmp.snowball.months,
    interestSaved: r2(cmp.interestSaved), monthsSaved: cmp.monthsSaved,
  },
  minPay: minPay.map((x) => ({ balance: x.balance, months: x.months, interest: r2(x.totalInterest) })),
  fixedPay: { balance: 9000, apr: 24.99, payment: 300, months: fixedPay.months, interest: r2(fixedPay.totalInterest) },
  budget,
  afford,
  pmi: {
    price: PRICE, pmi5: r2(pmi5.pmiMonthly), pmi10: r2(pmi10.pmiMonthly),
    monthsToCancel: pmi10.monthsUntilCancel, totalPmi: r2(pmi10.totalPMI),
    closingCosts: r2(cc.costs), pi: r2(pi400),
  },
  roth: {
    rothAfterTax: r2(roth.rothAfterTax), tradAfterTax: r2(roth.tradAfterTax),
    tradBalance: r2(roth.tradBalance), matchTotal: r2(roth.employerMatchTotal),
    upfrontTaxBreakYear: r2(roth.upfrontTaxBreakYear),
  },
  capGains: {
    gain: 50000, income: 60000,
    longTax: r2(cgLong.tax), longRate: cgLong.effectiveRate,
    shortTax: r2(cgShort.tax), shortRate: cgShort.effectiveRate,
    zeroUpTo: LTCG_ZERO_MAX, fifteenUpTo: LTCG_FIFTEEN_MAX,
  },
  social: ss,
};

fs.writeFileSync(OUT, JSON.stringify(data, null, 1));
console.log("wrote", OUT, "bytes", fs.statSync(OUT).size);
console.log(JSON.stringify({ netStates: NET_STATES, hysa: data.hysa, debt: data.debt, social: ss }, null, 0).slice(0, 600));
