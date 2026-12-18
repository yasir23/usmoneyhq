// lib/calc.test.ts — run with: node lib/calc.test.ts (Node 23.6+ type stripping)
import assert from "node:assert";
import {
  monthlyPayment,
  amortizationSchedule,
  yearlyAmortization,
  federalTax,
  fica,
  stateTax,
  TAX_YEAR,
  STD_DEDUCTION,
  FED_BRACKETS,
  SS_WAGE_BASE,
  LTCG_ZERO_MAX,
  marginalRate,
  NO_INCOME_TAX_STATES,
  round2,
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
  overtimePay,
  overtimeDeduction,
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
  SS_BEND_POINTS,
  debtSnowball,
  leaseVsBuy,
  mortgagePoints,
  pricePerSqft,
  constructionCost,
  calorieDeficit,
  loanCompare,
  savingsRate,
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
  hysaCompare,
  compareDebtStrategies,
  EXAMPLE_DEBTS,
  rothVs401k,
} from "./calc.ts";
// The state data layer. Imported so the consistency guard below can compare what
// the PAGE claims about a state against what the CALCULATOR charges for it.
import { STATES as STATES_ALL } from "./states.ts";
import { STATE_INCOME_TAX, SLUG_TO_ABBR } from "./stateRates.ts";
import { readFileSync } from "node:fs";

// $300k @ 6.5% / 30yr (360 mo) -> ~$1,896.20/mo (known value)
const p = monthlyPayment(300000, 6.5, 360);
assert.ok(Math.abs(p - 1896.2) < 1, `mortgage payment ${p} != ~1896`);

// 0% rate -> simple division
assert.ok(Math.abs(monthlyPayment(12000, 0, 12) - 1000) < 0.01);

// amortization totals: principal paid == original
const sched = amortizationSchedule(100000, 5, 120);
assert.strictEqual(sched.length, 120);
const totalPrincipal = round2(sched.reduce((a, r) => a + r.principal, 0));
assert.ok(Math.abs(totalPrincipal - 100000) < 1, `principal ${totalPrincipal}`);

// federal tax: $0 -> $0; $75k single -> 7670 on the 2026 table
// (taxable 58900 = 10% x 12400 + 12% x 38000 + 22% x 8500 = 1240 + 4560 + 1870)
assert.strictEqual(federalTax(0).tax, 0);
const ft = federalTax(75000);
assert.strictEqual(ft.stdDeduction, 16100, "2026 standard deduction");
assert.strictEqual(ft.taxable, 58900);
assert.ok(Math.abs(ft.tax - 7670) < 0.01, `federal ${ft.tax}`);

// ── YEAR-CONSTANT DRIFT GUARD (added 2026-09-16) ────────────────────────────
// The engine once carried 2025 brackets and a 2025 wage base while thousands of
// page titles claimed "2026 tax year"; capitalGains was on 2024 breakpoints.
// These assertions pin the published 2026 figures so the next year rollover is a
// deliberate edit (and a TEST FAILURE), never a silent staleness.
assert.strictEqual(TAX_YEAR, 2026);
assert.strictEqual(STD_DEDUCTION.single, 16100, "2026 std deduction single");
assert.strictEqual(STD_DEDUCTION.married, 32200, "2026 std deduction MFJ");
assert.strictEqual(SS_WAGE_BASE, 184500, "2026 OASDI wage base (IRS Pub 15)");
assert.strictEqual(FED_BRACKETS.single[0][1], 12400, "2026 10% band top");
assert.strictEqual(FED_BRACKETS.single[2][1], 105700, "2026 22% band top");
assert.strictEqual(FED_BRACKETS.single[6][1], Infinity, "37% band is open-ended");
assert.strictEqual(FED_BRACKETS.married[0][1], 24800, "2026 MFJ 10% band top");
// marginalRate boundaries (band edges are inclusive of the lower band)
assert.strictEqual(marginalRate(50400, "single"), 12);
assert.strictEqual(marginalRate(50401, "single"), 22);
assert.strictEqual(marginalRate(100800, "married"), 12, "MFJ 12% band top is inclusive");
assert.strictEqual(marginalRate(100801, "married"), 22, "MFJ 22% starts above 100800");
// the FICA cap must actually bind
const capped = fica(300000);
assert.strictEqual(capped.socialSecurity, round2(SS_WAGE_BASE * 0.062));
assert.ok(capped.socialSecurity < 300000 * 0.062, "SS tax is capped");
assert.ok(Math.abs(capped.medicare - (300000 * 0.0145 + 100000 * 0.009)) < 0.01, "extra 0.9% above $200k");

// FICA: $75k -> 5737.5
const f = fica(75000);
assert.ok(Math.abs(f.total - 5737.5) < 1, `fica ${f.total}`);

// state tax: TX = 0, CA ~ 5% of taxable
assert.strictEqual(stateTax(75000, "TX").tax, 0);
assert.ok(NO_INCOME_TAX_STATES.includes("TX"));
const ca = stateTax(75000, "CA");
assert.ok(ca.tax > 2900 && ca.tax < 3100, `CA ${ca.tax}`);

// ── PAGE vs CALCULATOR CONSISTENCY GUARD ───────────────────────────────────
// lib/states.ts `incomeTax: "none"` decides what the PAGE tells the reader
// ("No state income tax"); NO_INCOME_TAX_STATES decides what the CALCULATOR
// charges. If the two disagree, a page claims no income tax while still
// deducting state tax — a live contradiction on a money page.
//
// That shipped: Oregon and Montana were both marked incomeTax:"none" while
// calc.ts charged them 5% (its list correctly excluded them), so
// /salary-after-tax-calculator/oregon read "No state income tax" directly beside
// a state-tax deduction. Oregon's own note said "income taxed 4.75-9.9%" — the
// type field had been set from Oregon having no SALES tax.
//
// Asserted in BOTH directions, so neither list can drift from the other.
const pageSaysNone = STATES_ALL.filter((s) => s.incomeTax === "none").map((s) => s.abbr).sort();
const calcSaysNone = [...NO_INCOME_TAX_STATES].sort();
assert.deepStrictEqual(
  pageSaysNone,
  calcSaysNone,
  `states.ts incomeTax:"none" ${JSON.stringify(pageSaysNone)} != calc NO_INCOME_TAX_STATES ${JSON.stringify(calcSaysNone)}`,
);
assert.strictEqual(
  pageSaysNone.length,
  9,
  `expected 9 zero-income-tax states (AK FL NV NH SD TN TX WA WY), got ${pageSaysNone.length}`,
);
// Reverse direction: a state we charge tax must not have a note claiming it is untaxed.
for (const s of STATES_ALL) {
  if (s.incomeTax !== "none") {
    assert.ok(
      !/no (state )?income tax/i.test(s.incomeTaxNote),
      `${s.name} is taxed but its note claims otherwise: "${s.incomeTaxNote}"`,
    );
  }
}

// paycheck: $75k single TX biweekly -> gross 2884.62; net in range
const pc = paycheckBreakdown(75000, "TX", "single", 26);
assert.ok(Math.abs(pc.gross - 2884.62) < 1, `gross ${pc.gross}`);
assert.ok(pc.net > 2200 && pc.net < 2800, `net ${pc.net}`);

// debt payoff: $10k @ 18% with $400/mo
const dp = debtPayoff(10000, 18, 400, 0);
assert.ok(dp.months > 28 && dp.months < 36, `months ${dp.months}`);
assert.ok(dp.totalInterest > 2200 && dp.totalInterest < 3000, `interest ${dp.totalInterest}`);

// dti: front 22.5%, back 31.25%
const dt = dti(8000, 1800, 700);
assert.ok(Math.abs(dt.frontRatio - 22.5) < 0.1, `front ${dt.frontRatio}`);
assert.ok(Math.abs(dt.backRatio - 31.25) < 0.1, `back ${dt.backRatio}`);

// pmi: $400k, 10% down -> PMI > 0, cancels in range; 20% down -> no PMI
const pmi = pmiCalculator(400000, 10, 6.5, 30);
assert.ok(Math.abs(pmi.loanAmount - 360000) < 1);
assert.ok(pmi.pmiMonthly > 100 && pmi.pmiMonthly < 200, `pmi ${pmi.pmiMonthly}`);
assert.ok(pmi.monthsUntilCancel != null && pmi.monthsUntilCancel > 100 && pmi.monthsUntilCancel < 180, `cancel ${pmi.monthsUntilCancel}`);
assert.strictEqual(pmiCalculator(400000, 20, 6.5, 30).hasPMI, false);

// heloc: $50k @ 7% interest-only -> 291.67/mo; amortized higher
const hl = helocPayment(50000, 7, 120, true);
assert.ok(Math.abs(hl.monthly - 291.67) < 0.5, `heloc ${hl.monthly}`);
const hla = helocPayment(50000, 7, 120, false);
assert.ok(hla.monthly > hl.monthly, `amortized ${hla.monthly}`);

// heloc capacity: CLTV caps TOTAL debt against the property, so available room is
// value x CLTV - mortgage. Applying the cap to equity instead overstates it by
// mortgage x CLTV / 100 ($37,500 on the calculator defaults).
const cap85 = helocAvailable(500000, 250000, 85);
assert.strictEqual(cap85.cltvCap, 425000);
assert.strictEqual(cap85.available, 175000);
assert.ok(cap85.available < (500000 - 250000) * 0.85, "cap on property, not on equity");
assert.strictEqual(helocAvailable(500000, 250000, 90).available, 200000);
assert.strictEqual(helocAvailable(500000, 250000, 80).available, 150000);
assert.strictEqual(helocAvailable(500000, 450000, 85).available, 0, "no negative room above the cap");
assert.strictEqual(helocAvailable(500000, 500000, 85).equity, 0);

// refinance: $300k, 7% -> 5.5%, 25yr, $6k closing -> savings > 0, break-even finite
const rf = refinanceAnalysis(300000, 7.0, 5.5, 300, 6000);
assert.ok(rf.currentPayment > rf.newPayment, `cur ${rf.currentPayment} vs new ${rf.newPayment}`);
assert.ok(rf.monthlySavings > 150 && rf.monthlySavings < 400, `savings ${rf.monthlySavings}`);
assert.ok(rf.breakEvenMonths > 10 && rf.breakEvenMonths < 40, `be ${rf.breakEvenMonths}`);
assert.ok(rf.interestSaved > 0);

// retirement: 30 -> 65, $25k now, $500/mo, 7% -> balance well above contributions
const rr = retirementProjection(30, 65, 25000, 500, 7);
assert.ok(rr.years === 35);
assert.ok(rr.balanceAtRetirement > rr.totalContributions, `bal ${rr.balanceAtRetirement} vs contrib ${rr.totalContributions}`);
assert.ok(rr.monthlyIncome4pct > 1000, `income ${rr.monthlyIncome4pct}`);

// credit card minimum: $8k @ 22% -> decades at minimum
const cc = creditCardMinPayment(8000, 22);
assert.ok(cc.months > 200, `min months ${cc.months}`);
assert.ok(cc.totalInterest > 10000, `min interest ${cc.totalInterest}`);

// credit card minimum — BOTH DIRECTIONS on the "does it ever clear?" flag.
// 2% minimum vs a 24% APR = exactly break-even (2.00%/mo interest == 2.00%
// payment), so principal never falls and 600 months is a CAP, not a payoff date.
const ccNever = creditCardMinPayment(5000, 24);
assert.strictEqual(ccNever.paidOff, false, `24% paidOff ${ccNever.paidOff}`);
assert.strictEqual(ccNever.months, 600, `24% months ${ccNever.months}`);
assert.strictEqual(ccNever.finalBalance, 5000, `24% finalBalance ${ccNever.finalBalance}`);
// 29.99% is NEGATIVE amortisation: the balance grows past the starting amount.
const ccGrow = creditCardMinPayment(5000, 29.99);
assert.strictEqual(ccGrow.paidOff, false, `29.99% paidOff ${ccGrow.paidOff}`);
assert.ok(ccGrow.finalBalance > 5000, `29.99% finalBalance ${ccGrow.finalBalance} should exceed 5000`);
// ...and a genuinely amortising case must still report a real payoff date.
const ccOk = creditCardMinPayment(2000, 12);
assert.strictEqual(ccOk.paidOff, true, `12% paidOff ${ccOk.paidOff}`);
assert.strictEqual(ccOk.finalBalance, 0, `12% finalBalance ${ccOk.finalBalance}`);
assert.strictEqual(ccOk.months, 117, `12% months ${ccOk.months}`);
assert.ok(ccOk.months < 600, `12% must not hit the cap (${ccOk.months})`);

// child support: $5k/mo NCP, 2 kids -> 25% = $1,250
const cs = childSupportEstimate(5000, 3000, 2);
assert.ok(Math.abs(cs.monthly - 1250) < 1, `cs ${cs.monthly}`);

// concrete: 20x10x4in -> 66.7 ft³ = 2.47 yd³, ~148 60lb bags, ~$370 cost
const cc2 = concreteNeeds(20, 10, 4, 150);
assert.ok(Math.abs(cc2.cubicYards - 2.47) < 0.1, `yds ${cc2.cubicYards}`);
assert.ok(cc2.bags60 > 130 && cc2.bags60 < 170, `bags60 ${cc2.bags60}`);
assert.ok(Math.abs(cc2.cost - 370) < 20, `cost ${cc2.cost}`);

// tdee: 30y male, 5'10" (177.8cm), 180lb (81.6kg), moderate -> tdee ~2700-2900
const td = tdee(30, "male", 177.8, 81.6, 1.55);
assert.ok(td.bmr > 1700 && td.bmr < 1900, `bmr ${td.bmr}`);
assert.ok(td.tdee > 2600 && td.tdee < 3000, `tdee ${td.tdee}`);
assert.ok(td.cut === td.tdee - 500 && td.bulk === td.tdee + 300);

// water: 180lb (81.6kg), 30 min -> ~104 oz
const w = waterIntake(81.6, 30);
assert.ok(w.ounces > 90 && w.ounces < 120, `oz ${w.ounces}`);

// sleep: wake 6:30 AM -> 5 cycles (7.5h) = 11:00 PM bedtime
const sl = sleepCycles(6, 30);
assert.ok(sl.length === 3);
assert.ok(sl[1].cycles === 5 && sl[1].bedtime.includes("11:00"), `bed ${sl[1].bedtime}`);

// body fat (male): 70in, 34in waist, 15in neck -> ~15-25%
const bf = bodyFat("male", 177.8, 86.36, 38.1, 0);
assert.ok(bf.pct > 10 && bf.pct < 30, `bf ${bf.pct}`);
assert.ok(typeof bf.category === "string");

// paint: 14x12x8, 2 coats, 1 door, 2 windows -> ~2 gallons
const pt = paintNeeds(14, 12, 8, 2, 1, 2, 40);
assert.ok(pt.gallons >= 1 && pt.gallons <= 3, `gal ${pt.gallons}`);

// mulch: 20x10x3in -> 1.85 yd³, ~25 bags
const ml = mulchNeeds(20, 10, 3, 35);
assert.ok(Math.abs(ml.cubicYards - 1.85) < 0.1, `yds ${ml.cubicYards}`);
assert.ok(ml.bags > 20 && ml.bags < 30, `bags ${ml.bags}`);

// salary percentile: $50k -> ~50th; $150k -> ~95th
assert.ok(salaryPercentile(50000).percentile >= 45 && salaryPercentile(50000).percentile <= 55);
assert.ok(salaryPercentile(150000).percentile >= 93 && salaryPercentile(150000).percentile <= 97);

// home affordability: $120k income, $500 debt, $40k down, 6.5%, 30yr -> price > $400k
const ha = homeAffordability(120000, 500, 40000, 6.5, 30);
assert.ok(ha.maxPrice > 350000 && ha.maxPrice < 550000, `price ${ha.maxPrice}`);
assert.ok(ha.housingBudget > 2000 && ha.housingBudget < 3200, `budget ${ha.housingBudget}`);

// gpa: 3 credits A + 3 credits B -> 3.5
const gpa = gpaCalculate([{ credits: 3, points: GRADE_POINTS.A }, { credits: 3, points: GRADE_POINTS.B }]);
assert.ok(Math.abs(gpa.gpa - 3.5) < 0.01, `gpa ${gpa.gpa}`);

// due date: LMP Jan 15 2026, 28-day cycle -> due ~Oct 22 2026
const dd = dueDate(1, 15, 2026, 28);
assert.ok(dd.dueDate.includes("October"), `due ${dd.dueDate}`);
assert.ok(dd.trimester === "First" || dd.trimester === "Second" || dd.trimester === "Third");

// final grade: 82 current, 90 target, 30% weight -> need ~108.7 (impossible)
const eg = examScoreNeeded(82, 90, 30);
assert.ok(eg.needed > 100 && eg.possible === false, `needed ${eg.needed}`);
// 82 current, 90 target, 50% weight -> need 98
const eg2 = examScoreNeeded(82, 90, 50);
assert.ok(Math.abs(eg2.needed - 98) < 0.1 && eg2.possible === true, `needed2 ${eg2.needed}`);

// percentage: 15% of 200 = 30; 30 is 15% of 200; change 100->150 = +50%
assert.ok(Math.abs(percentageCalc("of", 15, 200).value - 30) < 0.01);
assert.ok(Math.abs(percentageCalc("iswhat", 30, 200).value - 15) < 0.01);
assert.ok(Math.abs(percentageCalc("change", 100, 150).value - 50) < 0.01);

// compound interest: contributions are MONTHLY, so total contributions are
// principal + contribution x 12 x years for EVERY compounding option. The old
// code multiplied them by the number of COMPOUNDING periods instead, so
// "Annually" claimed $14,000 contributed on $10,000 + $200/mo over 20 years and
// "Daily" claimed $1,470,000 with a $3,226,116.05 future value. The old
// assertion was a loose 130k-160k range on the monthly case alone, so it never
// exercised the other three options and passed the broken engine.
// Figures below are derived from the definition, not read back from the code.
const ci = compoundInterest(10000, 7, 20, 12, 200);
assert.ok(Math.abs(ci.futureValue - 144572.72) < 0.05, `ci monthly ${ci.futureValue}`);
assert.ok(Math.abs(ci.totalContributions - 58000) < 0.01, `ci contrib ${ci.totalContributions}`);
assert.ok(Math.abs(ci.interestEarned - 86572.72) < 0.05, `ci interest ${ci.interestEarned}`);

// The contribution clock is monthly whatever the compounding clock says.
for (const c of [1, 4, 12, 365]) {
  const r = compoundInterest(10000, 7, 20, c, 200);
  assert.ok(Math.abs(r.totalContributions - 58000) < 0.01,
    `contributions at compounds=${c} -> ${r.totalContributions}`);
}
assert.ok(Math.abs(compoundInterest(10000, 7, 20, 1, 200).futureValue - 140204.12) < 0.05);
assert.ok(Math.abs(compoundInterest(10000, 7, 20, 4, 200).futureValue - 143739.17) < 0.05);
assert.ok(Math.abs(compoundInterest(10000, 7, 20, 365, 200).futureValue - 144982.48) < 0.05);

// More frequent compounding is worth more, but only marginally — never a
// different order of magnitude. Ordering alone is not enough (the broken engine
// was also ordered), so the gap is bounded from both ends.
const ciAnn = compoundInterest(10000, 7, 20, 1, 200).futureValue;
const ciQtr = compoundInterest(10000, 7, 20, 4, 200).futureValue;
const ciMon = compoundInterest(10000, 7, 20, 12, 200).futureValue;
const ciDay = compoundInterest(10000, 7, 20, 365, 200).futureValue;
assert.ok(ciAnn < ciQtr && ciQtr < ciMon && ciMon < ciDay,
  `compounding order ${ciAnn} ${ciQtr} ${ciMon} ${ciDay}`);
assert.ok(ciDay - ciAnn > 4000 && ciDay - ciAnn < 6000,
  `daily-annual spread ${(ciDay - ciAnn).toFixed(2)} should be about 4778`);

// Interest can never exceed the future value, and a zero rate must not NaN.
for (const c of [1, 4, 12, 365]) {
  const r = compoundInterest(10000, 7, 20, c, 200);
  assert.ok(r.interestEarned < r.futureValue, `interest < FV at compounds=${c}`);
  assert.ok(Number.isFinite(r.futureValue), `finite FV at compounds=${c}`);
}
const ciZero = compoundInterest(10000, 0, 10, 12, 100);
assert.ok(Math.abs(ciZero.futureValue - 22000) < 0.01, `zero-rate FV ${ciZero.futureValue}`);
assert.ok(Math.abs(ciZero.interestEarned) < 0.01, `zero-rate interest ${ciZero.interestEarned}`);

// No contribution: plain compounding, unaffected by the monthly timeline.
assert.ok(Math.abs(compoundInterest(10000, 7, 20, 1, 0).futureValue - 38696.84) < 0.05);

// cd: the input is a quoted APY, and APY already includes compounding, so one
// full year is exactly principal x (1 + apy). The previous formula divided the
// APY by 12 and compounded monthly, counting compounding twice and returning
// 26,148.50 — an overstatement of 23.50 on 25,000. The old assertion accepted
// anything from 25,500 to 27,000, so it passed either answer and never caught it.
// These values are hardcoded from the definition, not from the implementation.
const cd = cdMaturity(25000, 4.5, 12);
assert.ok(Math.abs(cd.maturity - 26125.0) < 0.01, `cd ${cd.maturity}`);
assert.ok(Math.abs(cd.interest - 1125.0) < 0.01, `cd interest ${cd.interest}`);

// part-year terms take a fractional power: 25,000 x 1.045^(1/2) = 25,556.31
const cd6 = cdMaturity(25000, 4.5, 6);
assert.ok(Math.abs(cd6.maturity - 25556.31) < 0.01, `cd6 ${cd6.maturity}`);
const cd3 = cdMaturity(25000, 4.5, 3);
assert.ok(Math.abs(cd3.maturity - 25276.62) < 0.01, `cd3 ${cd3.maturity}`);

// multi-year: 10,000 x 1.05^2 = 11,025.00
const cd24 = cdMaturity(10000, 5, 24);
assert.ok(Math.abs(cd24.maturity - 11025.0) < 0.01, `cd24 ${cd24.maturity}`);

// overtime: $25/hr, 40 reg + 5 at 1.5x -> regular 1000, ot 187.5, total 1187.5
const ot = overtimePay(25, 40, 5, 0);
assert.ok(Math.abs(ot.regular - 1000) < 0.01 && Math.abs(ot.overtime - 187.5) < 0.01 && Math.abs(ot.total - 1187.5) < 0.01);

// tip: $85.50 @ 18% split 2 -> tip 15.39, per person ~50.45
const tp = tipCalc(85.5, 18, 2);
assert.ok(Math.abs(tp.tip - 15.39) < 0.1, `tip ${tp.tip}`);
assert.ok(Math.abs(tp.perPerson - 50.45) < 0.1, `pp ${tp.perPerson}`);

console.log("ALL CALC TESTS PASS");

// === New tool batch (Phase 2): student loan, loan, savings goal, net worth, hourly, gas, sqft, electric, bmi, simple interest, budget ===
{
  const r = amortizedPayment(20000, 7.5, 60);
  assert.ok(r.payment > 380 && r.payment < 420, "loan 20k@7.5% 60mo payment ~$400");
  assert.ok(r.totalInterest > 3600 && r.totalInterest < 4600, "loan total interest ~$4,010");
  const z = amortizedPayment(10000, 0, 12);
  assert.strictEqual(z.payment, 833.33, "0% loan splits principal evenly");
}
{
  const r = savingsGoal(10000, 1000, 300, 4);
  assert.ok(r.months > 24 && r.months < 36, "goal ~29 months");
  assert.ok(r.finalBalance >= 10000, "final balance reaches goal");
  const slow = savingsGoal(50000, 0, 100, 0);
  assert.strictEqual(slow.months, 500, "zero-interest goal is pure math");
}
{
  const r = netWorth(150000, 60000);
  assert.strictEqual(r.netWorth, 90000);
  const neg = netWorth(5000, 12000);
  assert.strictEqual(neg.netWorth, -7000);
}
{
  const r = hourlyToSalary(22, 40, 52);
  assert.strictEqual(r.annual, 45760);
  assert.strictEqual(r.weekly, 880);
}
{
  const r = gasCost(250, 25, 4);
  assert.strictEqual(r.gallons, 10);
  assert.strictEqual(r.cost, 40);
}
{
  const r = squareFootage(15, 12);
  assert.strictEqual(r.squareFeet, 180);
  assert.strictEqual(r.squareYards, 20);
}
{
  const r = electricityCost(1500, 4, 30, 0.17);
  assert.strictEqual(r.kwh, 180);
  assert.strictEqual(r.cost, 30.6);
}
{
  const r = bmiCalc(170, 69);
  assert.ok(r.bmi > 24.9 && r.bmi < 25.2, "5'9 170lb BMI ~25.1");
  assert.ok(r.category === "Overweight" || r.category === "Normal weight", "category sanity");
  const under = bmiCalc(120, 70);
  assert.ok(under.category === "Underweight", "low BMI category");
}
{
  const r = simpleInterest(5000, 5, 3);
  assert.strictEqual(r.interest, 750);
  assert.strictEqual(r.total, 5750);
}
{
  const r = budgetSplit(4200);
  assert.strictEqual(r.needs, 2100);
  assert.strictEqual(r.wants, 1260);
  assert.strictEqual(r.savings, 840);
}

console.log("ALL PHASE 2 CALC TESTS PASS");

// === New tool batch (Phase 2): student loan, loan, savings goal, net worth, hourly, gas, sqft, electric, bmi, simple interest, budget ===
{
  const r = amortizedPayment(20000, 7.5, 60);
  assert.ok(r.payment > 380 && r.payment < 420, "loan 20k@7.5% 60mo payment ~$400");
  assert.ok(r.totalInterest > 3600 && r.totalInterest < 4600, "loan total interest ~$4,010");
  const z = amortizedPayment(10000, 0, 12);
  assert.strictEqual(z.payment, 833.33, "0% loan splits principal evenly");
}
{
  const r = savingsGoal(10000, 1000, 300, 4);
  assert.ok(r.months > 24 && r.months < 36, "goal ~29 months");
  assert.ok(r.finalBalance >= 10000, "final balance reaches goal");
  const slow = savingsGoal(50000, 0, 100, 0);
  assert.strictEqual(slow.months, 500, "zero-interest goal is pure math");
}
{
  const r = netWorth(150000, 60000);
  assert.strictEqual(r.netWorth, 90000);
  const neg = netWorth(5000, 12000);
  assert.strictEqual(neg.netWorth, -7000);
}
{
  const r = hourlyToSalary(22, 40, 52);
  assert.strictEqual(r.annual, 45760);
  assert.strictEqual(r.weekly, 880);
}
{
  const r = gasCost(250, 25, 4);
  assert.strictEqual(r.gallons, 10);
  assert.strictEqual(r.cost, 40);
}
{
  const r = squareFootage(15, 12);
  assert.strictEqual(r.squareFeet, 180);
  assert.strictEqual(r.squareYards, 20);
}
{
  const r = electricityCost(1500, 4, 30, 0.17);
  assert.strictEqual(r.kwh, 180);
  assert.strictEqual(r.cost, 30.6);
}
{
  const r = bmiCalc(170, 69);
  assert.ok(r.bmi > 24.9 && r.bmi < 25.2, "5'9 170lb BMI ~25.1");
  const under = bmiCalc(120, 70);
  assert.ok(under.category === "Underweight", "low BMI category");
}
{
  const r = simpleInterest(5000, 5, 3);
  assert.strictEqual(r.interest, 750);
  assert.strictEqual(r.total, 5750);
}
{
  const r = budgetSplit(4200);
  assert.strictEqual(r.needs, 2100);
  assert.strictEqual(r.wants, 1260);
  assert.strictEqual(r.savings, 840);
}

console.log("ALL PHASE 2 CALC TESTS PASS");

// === Phase 2b: discount, sales tax, inflation, mpg, rent-vs-buy, 401k, emergency fund, closing costs, car affordability, dividends ===
{
  const r = discountPrice(120, 25);
  assert.strictEqual(r.savings, 30);
  assert.strictEqual(r.finalPrice, 90);
}
{
  const r = salesTaxAmount(499, 8.82);
  assert.ok(r.tax > 43 && r.tax < 45, "CA ~8.82% on $499 = $44.01");
  assert.strictEqual(r.total, 543.01);
  const zero = salesTaxAmount(100, 0);
  assert.strictEqual(zero.total, 100);
}
{
  const r = inflationValue(10000, 3, 10);
  assert.ok(r.futureValue > 13400 && r.futureValue < 13450, "$10k at 3% for 10y = ~$13,439");
  assert.ok(r.lossPct > 25 && r.lossPct < 26, "purchasing power loss ~25.6%");
}
{
  const r = mpgCalc(320, 11.4);
  assert.ok(r.mpg > 28 && r.mpg < 28.1, "320/11.4 = 28.07 mpg");
}
{
  const r = rentVsBuy(1800, 350000, 20, 6.5, 10, 3, 3);
  assert.ok(r.buyMonthly > 2200 && r.buyMonthly < 3200, "buy monthly ~$2,700 incl tax/maint");
  assert.ok(r.rentTotal > 240000 && r.rentTotal < 260000, "10y rent ~$248k with growth");
  assert.ok(r.homeValue > 450000 && r.homeValue < 480000, "$350k at 3% for 10y = ~$470k");
}
{
  const r = retirement401k(25000, 500, 100, 6, 85000, 7, 25);
  assert.strictEqual(r.monthlyMatch, 425, "match capped at 6% of $85k / 12 = $425");
  assert.strictEqual(r.monthlyTotal, 925);
  assert.ok(r.balance > 700000 && r.balance < 900000, "25y at 7% with $925/mo + $25k start ~$800k");
  const noMatch = retirement401k(0, 500, 0, 0, 0, 0, 1);
  assert.strictEqual(noMatch.balance, 6000);
}
{
  const r = emergencyFund(3500, 6);
  assert.strictEqual(r.target, 21000);
}
{
  const r = closingCosts(350000, 3);
  assert.strictEqual(r.costs, 10500);
  assert.strictEqual(r.totalCash, 360500);
}
{
  const r = carAffordability(450, 7, 60, 3000);
  assert.ok(r.loanAmount > 22000 && r.loanAmount < 24000, "$450 @ 7% 60mo = ~$22.7k loan");
  assert.ok(r.carPrice > 25000 && r.carPrice < 27000, "car price ~$25.7k");
}
{
  const r = dividendIncome(50000, 3.5, 10, true);
  assert.strictEqual(r.annualIncome, 1750);
  assert.strictEqual(r.monthlyIncome, 145.83);
  assert.ok(r.balanceAfterYears > 70000 && r.balanceAfterYears < 71000, "DRIP 10y ~$70.5k");
  const cash = dividendIncome(50000, 3.5, 10, false);
  assert.strictEqual(cash.balanceAfterYears, 50000);
}

console.log("ALL PHASE 2B CALC TESTS PASS");

// === Phase 2c: property tax, capital gains, salary-to-hourly ===
{
  const r = propertyTax(350000, 1.8);
  assert.strictEqual(r.annual, 6300);
  assert.strictEqual(r.monthly, 525);
  const z = propertyTax(250000, 0.5);
  assert.strictEqual(z.annual, 1250);
}
{
  const r = capitalGains(20000, 60000, "long");
  assert.strictEqual(r.tax, 3000, "long-term 15% bracket on $20k gain");
  assert.strictEqual(r.net, 17000);
  assert.strictEqual(r.effectiveRate, 15);
  const z = capitalGains(10000, 30000, "long");
  assert.strictEqual(z.tax, 0, "0% long-term bracket");
  // 2026 0%->15% breakpoint is 49,450 of taxable income (was 47,025 = 2024 figure)
  assert.strictEqual(capitalGains(10000, LTCG_ZERO_MAX - 10000, "long").tax, 0,
    "gain that stops exactly at the 0% ceiling is untaxed");
  assert.strictEqual(capitalGains(10000, LTCG_ZERO_MAX - 9000, "long").tax, round2(1000 * 0.15),
    "only the gain above the 0% ceiling is taxed at 15%");
  const s = capitalGains(10000, 60000, "short");
  // straddles the 12%/22% ordinary bands: 6500 x 12% + 3500 x 22% = 1550 (2026)
  assert.ok(Math.abs(s.tax - 1550) < 0.01, `short-term at ordinary rates ${s.tax}`);
  assert.ok(s.tax > 0 && s.tax < 3000, "short-term taxed as ordinary income");
}
{
  const r = salaryToHourly(65000, 40, 52);
  assert.strictEqual(r.hourly, 31.25);
  assert.strictEqual(r.weekly, 1250);
  assert.strictEqual(r.monthly, 5416.67);
}

console.log("ALL PHASE 2C CALC TESTS PASS");

// === Phase 3: amortization summary, ROI, markup, margin, 529, home equity, tax bracket, investment, rule of 72, raise ===
{
  const r = amortizationSummary(250000, 6.5, 30);
  assert.ok(r.payment > 1570 && r.payment < 1590, "250k@6.5% 30y = $1,580.17");
  assert.ok(r.totalInterest > 318000 && r.totalInterest < 320000, "total interest ~$318,861");
  assert.strictEqual(r.years, 30);
}
{
  const r = roiCalc(10000, 2500, 3);
  assert.strictEqual(r.roi, 25);
  assert.ok(r.annualized > 7 && r.annualized < 8, "annualized ~7.7%");
}
{
  const r = markupCalc(50, 40);
  assert.strictEqual(r.profit, 20);
  assert.strictEqual(r.price, 70);
}
{
  const r = marginCalc(50, 33);
  assert.ok(r.price > 74 && r.price < 75, "50/0.67 = $74.63");
  assert.ok(r.profit > 24 && r.profit < 25);
}
{
  const r = college529(10000, 250, 6, 10, 120000);
  assert.ok(r.balance > 58000 && r.balance < 60000, "~$59.2k projected");
  assert.ok(r.shortfall > 60000 && r.shortfall < 62000, "shortfall vs $120k");
}
{
  const r = homeEquity(400000, 280000);
  assert.strictEqual(r.equity, 120000);
  assert.strictEqual(r.ltv, 70);
}
{
  const r = taxBracketCalc(85000, "single");
  assert.strictEqual(r.marginal, 22);
  // taxable 68900 -> 1240 + 4560 + 22% x 18500 = 9870 (2026 table)
  assert.ok(Math.abs(r.tax - 9870) < 0.01, `$85k single federal ${r.tax}`);
  assert.ok(r.effective > 11.5 && r.effective < 11.7, `effective ${r.effective}%`);
  // top band reachable and open-ended
  assert.strictEqual(taxBracketCalc(700000, "single").marginal, 37);
  assert.strictEqual(taxBracketCalc(700000, "married").marginal, 35, "MFJ 37% starts at 768700");
}
{
  const r = investmentReturn(10000, 300, 7, 20);
  assert.ok(r.balance > 190000 && r.balance < 210000, "~$196.7k after 20y");
  assert.strictEqual(r.invested, 82000);
}
{
  const r = ruleOf72(8);
  assert.strictEqual(r.years, 9);
}
{
  const r = salaryRaise(65000, 5);
  assert.strictEqual(r.newSalary, 68250);
  assert.strictEqual(r.monthlyDelta, 270.83);
}

console.log("ALL PHASE 3 CALC TESTS PASS");

// === Keyword-implementation tests: extra payments ===
{
  const r = loanWithExtra(30000, 7, 60, 50);
  assert.ok(r.payment > 590 && r.payment < 600, "base payment ~$594");
  assert.ok(r.months < 60 && r.months > 50, "extra payments shorten term");
  assert.ok(r.interestSaved > 400 && r.interestSaved < 700, "saves ~$533 in interest");
  const z = loanWithExtra(10000, 0, 12, 0);
  assert.strictEqual(z.months, 12, "0% loan with no extra = full term");
}

console.log("ALL KEYWORD-IMPL TESTS PASS");

// === Phase 4: social security, snowball, lease-vs-buy, points, price/sqft, construction, deficit, loan compare, savings rate, refund ===
{
  const r = socialSecurityEstimate(45, 67, 75000);
  // Pinned exactly, not a loose range. This assertion is the ONLY thing standing
  // between a stale bend-point year and a published figure that is quietly wrong
  // on every Social Security page — a 2500-2800 range passed for years while the
  // engine used 2024 bend points (1,174/7,078) under a comment claiming 2026.
  // AIME $6,250 -> $1,286 x 0.9 + ($6,250 - $1,286) x 0.32 = $2,745.88 -> 2746.
  assert.strictEqual(SS_BEND_POINTS.first, 1286, "2026 first PIA bend point (SSA / FR 2025-19763)");
  assert.strictEqual(SS_BEND_POINTS.second, 7749, "2026 second PIA bend point");
  assert.strictEqual(r.pia, 2746, "$75k income PIA on 2026 bend points");
  assert.strictEqual(r.monthly, 2746, "claiming at FRA pays the PIA");
  assert.strictEqual(r.annual, 32951, "annual = 12 x unrounded PIA (32,950.56), not 12 x the rounded monthly");
  const early = socialSecurityEstimate(45, 62, 75000);
  assert.ok(early.monthly < r.monthly, "claiming early reduces benefit");
  // Statutory claiming-age factors: 5/9% per month for the first 36 months early, 5/12% beyond.
  assert.strictEqual(early.factor, 0.7, "claiming at 62 pays 70% of the FRA benefit");
  assert.strictEqual(socialSecurityEstimate(45, 65, 75000).factor, 0.867, "claiming at 65 pays ~86.7%");
  assert.strictEqual(r.factor, 1, "claiming at FRA pays 100%");
  assert.strictEqual(socialSecurityEstimate(45, 70, 75000).factor, 1.24, "delayed credits cap at +24% at 70");
  // Simple cumulative break-even vs claiming at 67.
  assert.strictEqual(early.breakEvenAge, 78.7, "62-vs-67 break-even ~78.7");
  assert.strictEqual(socialSecurityEstimate(45, 65, 75000).breakEvenAge, 80, "65-vs-67 break-even = 80");
  assert.strictEqual(socialSecurityEstimate(45, 70, 75000).breakEvenAge, 82.5, "70-vs-67 break-even = 82.5");
  assert.strictEqual(r.breakEvenAge, null, "no break-even when claiming at FRA");
}
{
  const r = debtSnowball([{ name: "A", balance: 1500, apr: 22, min: 60 }, { name: "B", balance: 5000, apr: 18, min: 150 }, { name: "C", balance: 12000, apr: 7, min: 250 }], 700, "snowball");
  assert.ok(r.months > 20 && r.months < 40, "snowball ~27 months");
  const av = debtSnowball([{ name: "A", balance: 1500, apr: 22, min: 60 }, { name: "B", balance: 5000, apr: 18, min: 150 }, { name: "C", balance: 12000, apr: 7, min: 250 }], 700, "avalanche");
  assert.ok(av.totalInterest <= r.totalInterest + 1, "avalanche <= snowball interest");
}
{
  const r = leaseVsBuy(35000, 36, 420, 55, 7, 60, 3000);
  assert.strictEqual(r.leaseTotal, 18120);
  assert.ok(r.buyPayment > 630 && r.buyPayment < 640, "buy payment ~$634");
}
{
  const r = mortgagePoints(300000, 6.5, 1, 30);
  assert.strictEqual(r.pointCost, 3000);
  assert.strictEqual(r.reducedRate, 6.25);
  assert.ok(r.monthlySavings > 40 && r.monthlySavings < 60, "~$49/mo saved");
  assert.ok(r.breakevenMonths > 50 && r.breakevenMonths < 70, "break-even ~61 months");
}
{
  const r = pricePerSqft(350000, 1800);
  assert.ok(r.pricePerSqft > 194 && r.pricePerSqft < 195, "~$194.44/sqft");
}
{
  const r = constructionCost(2000, 200);
  assert.strictEqual(r.total, 400000);
}
{
  const r = calorieDeficit(2400, 1900, 15);
  assert.strictEqual(r.deficit, 500);
  assert.ok(r.weeks > 14 && r.weeks < 16, "15lb at 500 cal/day = 15 weeks");
}
{
  const r = loanCompare({ amount: 20000, rate: 8, months: 60 }, { amount: 20000, rate: 6, months: 48 });
  assert.ok(r.a.payment > 400 && r.a.payment < 410, "A ~$405");
  assert.ok(r.b.payment > 465 && r.b.payment < 475, "B ~$470");
}
{
  const r = savingsRate(5000, 1000);
  assert.strictEqual(r.rate, 20);
}
{
  // --- Savings rate timeline: the figures quoted in the note and the FAQ ---
  // $5,000 take-home, $1,000 saved => 20%, $48,000 spend, $1,200,000 at a 4% rule.
  const d = savingsRateTimeline(5000, 1000);
  assert.strictEqual(d.rate, 20, "defaults are a 20% rate");
  assert.strictEqual(d.annualSaved, 12000, "$1,000/mo is $12,000/yr");
  assert.strictEqual(d.target, 1200000, "48,000 / 0.04 = 1,200,000");
  assert.strictEqual(d.months, 436, "436 months to the target at 5% real");
  assert.strictEqual(d.years, 36.34, "436 months = 36.34 years");
  // The three rates the note cites: 10% ~51 years, 25% ~32, 50% ~16.
  assert.strictEqual(savingsRateTimeline(5000, 500).months, 611, "10% -> 611 months (50.9 yrs)");
  assert.strictEqual(savingsRateTimeline(5000, 1250).months, 379, "25% -> 379 months (31.6 yrs)");
  assert.strictEqual(savingsRateTimeline(5000, 2500).months, 196, "50% -> 196 months (16.4 yrs)");
  // The FAQ's "10% to 15% saves 8.5 years" claim, computed rather than asserted.
  const ten = savingsRateTimeline(5000, 500).years!;
  const fifteen = savingsRateTimeline(5000, 750).years!;
  assert.ok(Math.abs(ten - fifteen - 8.5) < 0.06, `10%->15% gap ${(ten - fifteen).toFixed(2)} yrs`);
  // A higher withdrawal rate needs a smaller nest egg and therefore less time.
  assert.ok(
    savingsRateTimeline(5000, 1000, 5, 5).months! < savingsRateTimeline(5000, 1000, 5, 4).months!,
    "5% withdrawal reaches independence sooner than 4%"
  );
  // Zero contributions have no finite annuity solution -- must be null, never Infinity.
  const z = savingsRateTimeline(5000, 0);
  assert.strictEqual(z.rate, 0);
  assert.strictEqual(z.months, null, "no contributions => no timeline");
  // Saving everything leaves nothing to fund: target 0, timeline 0.
  const all = savingsRateTimeline(5000, 5000);
  assert.strictEqual(all.target, 0, "spending 0 needs no nest egg");
  assert.strictEqual(all.months, 0);
}
{
  const r = taxRefundEstimate(75000, 9000, "single");
  // 2026 federal on $75k is 7670, so $9,000 withheld -> $1,330 refund
  assert.ok(Math.abs(r.tax - 7670) < 0.01, `$75k federal ${r.tax}`);
  assert.ok(Math.abs(r.refund - 1330) < 0.01, `refund ${r.refund}`);
  // withholding below the liability is an amount OWED, not a refund
  const owe = taxRefundEstimate(75000, 6000, "single");
  assert.strictEqual(owe.refund, 0);
  assert.ok(Math.abs(owe.owed - 1670) < 0.01, `owed ${owe.owed}`);
}

console.log("ALL PHASE 4 CALC TESTS PASS");

// === Phase 5: stock profit, investment property, escrow, commission, RMD, savings bonds ===
{
  const r = stockProfit(100, 50, 65, 0.5);
  assert.strictEqual(r.profit, 1442.5);
  assert.ok(r.roi > 28 && r.roi < 29, "ROI ~28.85%");
}
{
  const r = investmentProperty(250000, 20, 1800, 400, 7, 30);
  assert.ok(r.monthlyPayment > 1320 && r.monthlyPayment < 1340, "mortgage ~$1,330");
  assert.ok(r.capRate > 6.5 && r.capRate < 7.5, "cap rate ~7%");
}
{
  const r = escrowEstimate(350000, 20, 1.1, 1500);
  assert.ok(r.monthlyEscrow > 440 && r.monthlyEscrow < 460, "escrow ~$445/mo");
  assert.strictEqual(r.annualPropertyTax, 3850);
}
{
  const r = commissionCalc(400000, 5);
  assert.strictEqual(r.commission, 20000);
  assert.strictEqual(r.netToSeller, 380000);
}
{
  const r = rmdEstimate(500000, 73);
  assert.ok(r.rmd > 18000 && r.rmd < 19000, "RMD ~$18,868");
  assert.strictEqual(r.factor, 26.5);
}
{
  const r = savingsBondValue(1000, 2.5, 10);
  assert.ok(r.value > 1280 && r.value < 1290, "2.5% semiannual 10y = $1,282.43");
}

console.log("ALL PHASE 5 CALC TESTS PASS");

// === Phase 6: tile, fence, gravel, topsoil, carpet, wallpaper, sod, drywall, heart rate ===
{
  const r = tileNeeds(200, 12, 10);
  assert.strictEqual(r.tiles, 220);
  assert.strictEqual(r.boxes, 22);
}
{
  const r = fenceNeeds(120, 8);
  assert.strictEqual(r.panels, 15);
}
{
  const r = gravelNeeds(30, 12, 4, 45);
  assert.ok(r.cubicYards > 4.4 && r.cubicYards < 4.5, "30x12x4in = 4.44 yd");
  assert.ok(r.cost > 195 && r.cost < 205, "cost ~$200");
}
{
  const r = carpetNeeds(14, 12, 3.5);
  assert.strictEqual(r.sqft, 168);
  assert.strictEqual(r.sqYards, 18.67);
  assert.strictEqual(r.cost, 588);
}
{
  const r = wallpaperNeeds(12, 10, 8, 56);
  assert.strictEqual(r.wallArea, 352);
  assert.ok(r.rolls > 6 && r.rolls < 8, "~7 rolls");
}
{
  // --- pattern repeat (added 2026-09-16) -----------------------------------
  // Closed from keyword mining: "wallpaper calculator with pattern repeat".
  // Extra paper = perimeter x (repeatIn / 12); the roll width cancels out, which
  // is why no roll-width input is needed. See the derivation in lib/calc.ts.
  const plain = wallpaperNeeds(12, 10, 8, 56);
  assert.strictEqual(plain.rolls, 7, "regression: plain paper still 7 rolls");
  assert.strictEqual(plain.repeatExtra, 0, "no repeat => no extra paper");
  assert.strictEqual(plain.wastePct, 10, "plain paper waste unchanged at 10%");

  const r18 = wallpaperNeeds(12, 10, 8, 56, 18);
  assert.strictEqual(r18.wallArea, 352);
  assert.strictEqual(r18.repeatExtra, 66, "44 ft perimeter x 1.5 ft = 66 sq ft");
  assert.strictEqual(r18.rolls, 9, "352 + 35.2 waste + 66 repeat = 453.2 -> 9 rolls");
  assert.strictEqual(r18.wastePct, 28.75);
  assert.ok(r18.rolls > plain.rolls, "patterned paper needs more rolls than plain");

  // a taller wall spreads the same repeat over more area => proportionally less waste
  assert.strictEqual(wallpaperNeeds(12, 10, 10, 56, 18).wastePct, 25, "10 ft wall, 18 in repeat");
  assert.strictEqual(wallpaperNeeds(12, 10, 8, 56, 12).rolls, 8, "12 in repeat -> 8 rolls");
  // a negative repeat must behave exactly like plain paper, never reduce the count
  assert.strictEqual(wallpaperNeeds(12, 10, 8, 56, -5).rolls, 7, "negative repeat = no repeat");
  // degenerate input must not produce NaN
  const zero = wallpaperNeeds(0, 0, 8, 56, 18);
  assert.ok([zero.rolls, zero.repeatExtra, zero.wastePct].every((n) => !Number.isNaN(n)), "zero room is not NaN");
}
{
  const r = sodNeeds(40, 25, 250);
  assert.strictEqual(r.sqft, 1000);
  assert.strictEqual(r.pallets, 3);
  assert.strictEqual(r.cost, 750);
}
{
  const r = drywallNeeds(12, 10, 8, 60);
  assert.strictEqual(r.sheets, 13);
}
{
  const r = heartRate(35, 65);
  assert.strictEqual(r.max, 185);
  assert.ok(r.targetLow > 120 && r.targetLow < 130, "Karvonen low ~125");
  assert.ok(r.targetHigh > 160 && r.targetHigh < 170, "Karvonen high ~167");
}

console.log("ALL PHASE 6 CALC TESTS PASS");

// === Phase 7: percent change, money lasts, moving cost, life insurance, remodel cost ===
{
  const r = percentChange(100, 125);
  assert.strictEqual(r.change, 25);
  const d = percentChange(50, 40);
  assert.strictEqual(d.change, -20);
}
{
  const r = moneyLasts(500000, 2500, 5);
  assert.ok(r.years > 30 && r.years < 40, "lasts ~36 years at 5%");
  const z = moneyLasts(100000, 10000, 0);
  assert.strictEqual(z.months, 10);
}
{
  // Inflation raises spending every year, so the runway must get strictly shorter.
  const nominal = moneyLasts(500000, 2500, 5, 0);
  const two = moneyLasts(500000, 2500, 5, 2);
  const twoFive = moneyLasts(500000, 2500, 5, 2.5);
  const three = moneyLasts(500000, 2500, 5, 3);
  assert.strictEqual(nominal.months, moneyLasts(500000, 2500, 5).months, "4th arg defaults to 0");
  assert.strictEqual(nominal.months, 431, "500k/2.5k/5% = 431 months nominal");
  assert.strictEqual(twoFive.months, 265, "same at 2.5% inflation = 265 months");
  assert.ok(three.months < twoFive.months && twoFive.months < two.months && two.months < nominal.months,
    "higher inflation => shorter runway, monotonic");
  assert.ok(twoFive.finalYearWithdrawal > 2500, "final-year spending is inflated, not flat");
  // Real value of the final cheque should land near the original withdrawal
  assert.ok(Math.abs(twoFive.realFinalWithdrawal - 2500) / 2500 < 0.05,
    "final cheque in today's dollars ~= starting withdrawal");
  // Zero inflation must not change the cheque value
  assert.strictEqual(nominal.finalYearWithdrawal, 2500);
  assert.strictEqual(nominal.realFinalWithdrawal, 2500);
}
{
  const r = movingCost(50, 4, 50, 150);
  assert.strictEqual(r.total, 625);
}
{
  const r = lifeInsuranceNeeds(75000, 20, 250000, 15000, 50000);
  assert.strictEqual(r.incomeReplacement, 1050000);
  assert.strictEqual(r.needs, 1265000);
}
{
  const r = remodelCost("kitchen", 200, "mid");
  assert.strictEqual(r.low, 30000);
  assert.strictEqual(r.high, 50000);
}

console.log("ALL PHASE 7 CALC TESTS PASS");

// === Phase 8: date + time duration ===
{
  const r = daysBetween(2026, 1, 1, 2026, 12, 31);
  assert.strictEqual(r.days, 364);
  const leap = daysBetween(2024, 1, 1, 2025, 1, 1);
  assert.strictEqual(leap.days, 366);
}
{
  const r = timeDuration(9, 0, 17, 30);
  assert.strictEqual(r.hours, 8);
  assert.strictEqual(r.remMinutes, 30);
  const night = timeDuration(22, 0, 6, 0);
  assert.strictEqual(night.hours, 8);
}

console.log("ALL PHASE 8 CALC TESTS PASS");

// === Phase 9: mileage, retirement age, break-even ===
{
  const r = mileageReimbursement(100, 70);
  assert.strictEqual(r.reimbursement, 70);
  const r2 = mileageReimbursement(250, 70);
  assert.strictEqual(r2.reimbursement, 175);
}
{
  const r = retirementAge(1980);
  assert.strictEqual(r.fraMonths, 804); // 67
  assert.strictEqual(r.reductionPct, 30);
  const r2 = retirementAge(1954);
  assert.strictEqual(r2.fraLabel, "66");
}
{
  const r = breakEven(50000, 25, 10);
  assert.strictEqual(r.units, 3334);
  assert.strictEqual(r.contributionPerUnit, 15);
}

console.log("ALL PHASE 9 CALC TESTS PASS");

// === Balloon payment on amortization ===
{
  const base = amortizationSummary(250000, 6.5, 30);
  assert.ok(base.payment > 1570 && base.payment < 1590, "no-balloon payment ~$1,580");
  const b = amortizationSummary(250000, 6.5, 30, 100000);
  assert.ok(b.payment < base.payment, "balloon lowers the monthly payment");
  assert.strictEqual(b.balloon, 100000);
  assert.ok(Math.abs(b.totalPaid - (b.payment * 360 + 100000)) < 2, "total = payments + balloon");
  assert.ok(b.totalInterest > base.totalInterest, "balloon on fixed term raises total interest (slower paydown)");
}

console.log("ALL BALLOON TESTS PASS");

// === Year-by-year amortization: the schedule /amortization-schedule-calculator shows ===
// The page is titled "Amortization Schedule Calculator", so the rows it renders have
// to reconcile with the summary printed above them. These assertions pin that: the
// year rows must sum back to the loan amount and to amortizationSummary's interest,
// and an extra payment must shorten the schedule (both directions — a schedule that
// ignored the extra payment would pass every "is a number" check).
{
  const summary = amortizationSummary(250000, 6.5, 30);
  const yrs = yearlyAmortization(250000, 6.5, summary.payment, 360);
  assert.strictEqual(yrs.length, 30, `30-year loan rolls up to 30 year rows (got ${yrs.length})`);
  assert.ok(Math.abs(yrs[yrs.length - 1].balance) < 0.01, "final year-end balance clears the loan");
  assert.strictEqual(yrs.reduce((s, y) => s + y.months, 0), 360, "month counts add back to the term");

  const principalPaid = yrs.reduce((s, y) => s + y.principal, 0);
  assert.ok(Math.abs(principalPaid - 250000) < 1, `principal column sums to the loan (${principalPaid})`);
  const interestPaid = yrs.reduce((s, y) => s + y.interest, 0);
  assert.ok(
    Math.abs(interestPaid - summary.totalInterest) < 1,
    `interest column sums to the summary total (${interestPaid} vs ${summary.totalInterest})`
  );

  // Front-loaded interest: year 1 must be mostly interest, and the crossover to
  // mostly-principal must happen somewhere in the middle of a 30-year term.
  assert.ok(yrs[0].interest > yrs[0].principal, "year 1 is mostly interest");
  assert.ok(yrs[29].principal > yrs[29].interest, "year 30 is mostly principal");
  const crossover = yrs.findIndex((y) => y.principal > y.interest);
  assert.ok(crossover > 5 && crossover < 25, `principal overtakes interest mid-term (year ${crossover + 1})`);

  // Extra payment: fewer years, less interest.
  const faster = yearlyAmortization(250000, 6.5, summary.payment + 100, 360);
  assert.ok(faster.length < 30, "an extra $100/mo clears the loan in fewer years");
  assert.ok(
    faster.reduce((s, y) => s + y.interest, 0) < interestPaid,
    "an extra $100/mo costs less interest"
  );

  // Balloon: capped at the term, the last row must show the balloon still owed
  // rather than amortising past it at the balloon-adjusted payment.
  const bl = amortizationSummary(250000, 6.5, 30, 100000);
  const blRows = yearlyAmortization(250000, 6.5, bl.payment, 360);
  assert.strictEqual(blRows.length, 30, "balloon loan still runs the full term");
  assert.ok(
    Math.abs(blRows[29].balance - 100000) < 5,
    `balloon left outstanding at the end (${blRows[29].balance})`
  );

  // A payment that does not cover the interest cannot amortise.
  assert.deepStrictEqual(yearlyAmortization(1000, 12, 5), [], "payment below interest returns no rows");
  assert.deepStrictEqual(yearlyAmortization(0, 6.5, 1000), [], "no principal returns no rows");
}

console.log("ALL YEAR-BY-YEAR AMORTIZATION TESTS PASS");

// === State-specific income tax (added 2026-09-26) =========================
//
// stateTax() previously applied a flat 5% to every income-tax state, so a page
// titled "California Salary After Tax Calculator" computed California the same
// as Illinois and the same as everywhere else — an external audit flagged the
// promise-versus-delivery gap on a YMYL topic. It now uses each state's real
// schedule via lib/stateRates.ts, generated from lib/states.ts.
//
// These pin the properties that make the model defensible. They fail loudly if
// the generated table ever drifts from the page data.
{
  // 1. The generated table must agree with the note the PAGE shows the reader.
  //    A mismatch means the page quotes one range while the calculator uses
  //    another — the same class of contradiction the no-income-tax guard above
  //    exists to catch.
  for (const s of STATES_ALL) {
    const rate = STATE_INCOME_TAX[s.abbr];
    assert.ok(rate, `stateRates.ts is missing ${s.abbr} (${s.slug})`);
    if (s.incomeTax === "none") {
      assert.strictEqual(rate.low, 0, `${s.abbr} page says none but rate.low=${rate.low}`);
      assert.strictEqual(rate.high, 0, `${s.abbr} page says none but rate.high=${rate.high}`);
    } else {
      const nums = (s.incomeTaxNote.match(/\d+(?:\.\d+)?/g) || []).map(Number);
      assert.ok(nums.length >= 1, `${s.abbr} note carries no rate: ${s.incomeTaxNote}`);
      assert.strictEqual(rate.low, Math.min(...nums), `${s.abbr} low ${rate.low} != "${s.incomeTaxNote}"`);
      assert.strictEqual(rate.high, Math.max(...nums), `${s.abbr} high ${rate.high} != "${s.incomeTaxNote}"`);
    }
    assert.strictEqual(SLUG_TO_ABBR[s.slug], s.abbr, `slug map wrong for ${s.slug}`);
  }

  // 2. No-income-tax states charge nothing.
  for (const abbr of NO_INCOME_TAX_STATES) {
    assert.strictEqual(stateTax(75000, abbr).tax, 0, `${abbr} should charge 0`);
  }

  // 3. Flat states use their EXACT rate, not 5%.
  const ilTaxable = 100000 - STD_DEDUCTION.single;
  const il = stateTax(100000, "IL");
  assert.ok(Math.abs(il.tax - ilTaxable * 0.0495) < 0.05, `IL ${il.tax} should be 4.95% of ${ilTaxable}`);
  assert.notStrictEqual(il.tax, round2(ilTaxable * 0.05), "IL must not still use the flat 5%");

  // 4. A progressive state's effective rate sits between its own endpoints.
  //    California's top rate is 13.3% but applies only above roughly $1M, so
  //    charging it at $75k would be a far worse error than the 5% replaced.
  const ca75 = stateTax(75000, "CA");
  const caEff = (ca75.tax / (75000 - STD_DEDUCTION.single)) * 100;
  assert.ok(caEff >= 1 && caEff <= 13.3, `CA effective ${caEff.toFixed(2)}% outside 1-13.3%`);
  assert.ok(caEff < 8, `CA effective ${caEff.toFixed(2)}% implausibly high at $75k`);

  // 5. Monotonic: earning more never lowers the effective rate.
  let prev = 0;
  for (const inc of [30000, 60000, 100000, 200000, 500000, 1000000]) {
    const eff = (stateTax(inc, "CA").tax / Math.max(1, inc - STD_DEDUCTION.single)) * 100;
    assert.ok(eff >= prev - 1e-9, `CA effective fell from ${prev} to ${eff} at ${inc}`);
    prev = eff;
  }

  // 6. "State-specific" must mean states differ from one another.
  const charges = ["CA", "TX", "IL", "OR", "FL", "NY", "WA", "CO"].map((a) => stateTax(120000, a).tax);
  assert.ok(new Set(charges).size >= 5, `expected varied charges, got ${JSON.stringify(charges)}`);
  assert.ok(charges[1] === 0 && charges[4] === 0 && charges[6] === 0, "TX, FL and WA must all be 0");

  // 7. A slug works as well as an abbreviation.
  assert.strictEqual(stateTax(75000, "california").tax, ca75.tax, "slug lookup must match abbr lookup");

  // 8. No page may still describe the state line as a flat 5% national estimate.
  //    The calculator no longer does that, so a page saying so contradicts the
  //    number printed beside it. This is the same failure mode as the Oregon /
  //    Montana guard above, in the opposite direction: there the page promised
  //    less than the calculator did, here it promised something untrue.
  //
  //    It shipped once already — six hardcoded strings survived the change to
  //    stateTax() and the first rebuild still rendered "5% flat national
  //    estimate" beside a state-specific figure.
  for (const rel of ["components/ToolPageShell.tsx", "lib/tools.ts"]) {
    const src = readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
    assert.ok(
      !/5% flat|flat national estimate|flat state estimate/i.test(src),
      `${rel} still describes the state tax line as a flat 5% national estimate`,
    );
  }

  console.log(`STATE TAX TESTS PASS (CA $75k = $${ca75.tax}, IL $100k = $${il.tax})`);
}

// === IRC 225 overtime deduction + credit-card extra payments + round concrete ===
// (SEO-agent pass, 2026-09-28. Every figure printed on the overtime, credit-card
// and concrete pages is recomputed here, so a page that quotes a number the
// engine no longer returns fails the build instead of shipping.)
{
  // --- Overtime: the page's headline example, $25/hr with 5 OT hours a week ---
  const ot = overtimePay(25, 40, 5, 0);
  assert.strictEqual(ot.premium, 62.5, `weekly FLSA premium ${ot.premium}`);
  assert.strictEqual(ot.premium * 52, 3250, "annual qualified OT premium must be $3,250");
  assert.strictEqual(ot.overtime * 52, 9750, "full annual OT pay must be $9,750");

  // The benefit is a deduction x marginal rate, NOT the deduction itself.
  const d = overtimeDeduction(3250, "single", 60000);
  assert.strictEqual(d.deduction, 3250, "under the cap, the whole premium is deductible");
  assert.strictEqual(d.reduction, 0, "no phase-out below $150,000");
  assert.strictEqual(marginalRate(60000 - STD_DEDUCTION.single, "single"), 12, "12% bracket at $60k");
  assert.strictEqual(Math.round((d.deduction * 12) / 100), 390, "tax saved at 12% must be $390");
  assert.strictEqual(Math.round((d.deduction * 22) / 100), 715, "and $715 at a 22% marginal rate");

  // Caps differ by filing status.
  assert.strictEqual(overtimeDeduction(999999, "single", 0).deduction, 12500, "single cap $12,500");
  assert.strictEqual(overtimeDeduction(999999, "married", 0).deduction, 25000, "joint cap $25,000");
  assert.strictEqual(overtimeDeduction(999999, "married", 120000).deduction, 25000, "joint threshold is $300,000");

  // Phase-out: $100 per $1,000 over the threshold; zero at $275k / $550k.
  assert.strictEqual(overtimeDeduction(20000, "single", 150000).deduction, 12500, "no reduction at the threshold");
  assert.strictEqual(overtimeDeduction(20000, "single", 200000).deduction, 7500, "$50k over = $5,000 off the cap");
  assert.strictEqual(overtimeDeduction(20000, "single", 275000).deduction, 0, "gone at $275,000 single");
  assert.strictEqual(overtimeDeduction(30000, "married", 550000).deduction, 0, "gone at $550,000 joint");
  assert.strictEqual(overtimeDeduction(0, "single", 0).deduction, 0, "no premium, no deduction");

  // Only the FLSA half-premium counts — a 2x hour deducts 0.5x, never 1.0x.
  assert.strictEqual(overtimePay(20, 40, 0, 5).premium, 50, "5 double-time hours at $20 = $50 premium");
  assert.strictEqual(overtimePay(20, 40, 0, 5).overtime, 200, "the same hours PAY $200");

  // --- Credit card: an extra payment must shorten the term AND cut interest ---
  const ccBase = debtPayoff(8000, 22, 250, 0);
  const ccExtra = debtPayoff(8000, 22, 250, 100);
  assert.strictEqual(ccBase.months, 49, `base payoff ${ccBase.months} months`);
  assert.strictEqual(ccExtra.months, 30, `with $100 extra ${ccExtra.months} months`);
  assert.strictEqual(ccBase.months - ccExtra.months, 19, "19 months sooner");
  assert.strictEqual(Math.round(ccBase.totalInterest - ccExtra.totalInterest), 1695, "interest saved ~$1,695");
  assert.ok(ccExtra.totalInterest < ccBase.totalInterest, "extra payments must reduce interest");
  assert.ok(ccExtra.months < ccBase.months, "extra payments must shorten the term");
  assert.strictEqual(debtPayoff(8000, 22, 250, 0).months, ccBase.months, "extra=0 must change nothing");

  // --- Concrete: the round-column / post-hole figures in the FAQ ---
  // Bag yields are the same constants concreteNeeds() uses: 0.45 and 0.6 cu ft.
  const cyl = (diaIn: number, heightFt: number) => Math.PI * (diaIn / 24) ** 2 * heightFt;
  assert.ok(Math.abs(cyl(12, 4) - 3.1416) < 0.01, `12in x 4ft = ${cyl(12, 4)} cu ft`);
  assert.strictEqual(Math.ceil(cyl(12, 4) / 0.45), 7, "12in x 4ft = seven 60 lb bags");
  assert.strictEqual(Math.ceil(cyl(12, 4) / 0.6), 6, "12in x 4ft = six 80 lb bags");
  assert.strictEqual(Math.ceil(cyl(10, 3) / 0.45), 4, "10in x 3ft = four 60 lb bags");
  assert.strictEqual(Math.ceil(cyl(9, 3) / 0.45), 3, "9in x 3ft = three 60 lb bags");
  assert.strictEqual(Math.ceil(cyl(12, 3) / 0.45), 6, "12in x 3ft = six 60 lb bags");
  assert.strictEqual(Math.ceil(27 / 0.45), 60, "a cubic yard is 60 x 60 lb bags");
  assert.strictEqual(Math.ceil(27 / 0.6), 45, "a cubic yard is 45 x 80 lb bags");

  console.log("ALL OVERTIME / CREDIT-CARD / CONCRETE CONTENT TESTS PASS");


  // --- HYSA vs national average: month-end contributions, APY effective ---
  const hy = hysaCompare(10000, 300, 4.5, 0.45, 5);
  assert.ok(hy.hysaBalance > hy.bankBalance, "HYSA must beat the 0.45% average");
  assert.ok(hy.extraInterest > 0, "extra interest must be positive");
  assert.strictEqual(hy.contributed, 28000, "10,000 + 60*300 = 28,000 contributed");
  assert.strictEqual(hy.hysaBalance, Math.round((hy.contributed + hy.hysaInterest) * 100) / 100, "balance = contributions + interest");
  assert.ok(hy.hysaSeries.length === 6, "one series point per year plus year 0");

  // --- Avalanche vs snowball: avalanche never costs more interest ---
  const dc = compareDebtStrategies(EXAMPLE_DEBTS, 200);
  assert.ok(dc.avalanche.totalInterest <= dc.snowball.totalInterest, "avalanche must not cost more interest than snowball");
  assert.ok(dc.avalanche.months > 0 && dc.avalanche.months <= 600, "payoff within loop cap");
  assert.strictEqual(dc.snowball.order[0].name, "Credit card", "snowball clears the smallest balance first");
  assert.strictEqual(dc.avalanche.order[0].name, "Credit card", "credit card has the highest APR too");
  assert.ok(dc.avalanche.totalPaid > 0, "total paid is positive");

  // --- Roth vs 401k: employer match enters the 401(k) balance ---
  const rv = rothVs401k(30, 65, 7500, 50, 22, 22, 7);
  assert.ok(rv.tradBalance > rv.rothBalance, "401k includes the employer match");
  assert.ok(rv.rothAfterTax > 0 && rv.tradAfterTax > 0, "both after-tax values positive");
  assert.strictEqual(rv.years, 35, "35 years to retirement");
  assert.ok(rv.employerMatchTotal === 131250, "50% of 7,500 x 35 years = 131,250");
  assert.strictEqual(rv.winner, rv.rothAfterTax > rv.tradAfterTax ? "Roth IRA" : "Traditional 401(k)");

  console.log("HYSA / DEBT AVALANCHE / ROTH-401K TESTS PASS");
}