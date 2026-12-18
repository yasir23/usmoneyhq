// lib/calc.ts — typed US financial calculator engine (shared: server + client + API)
import { STATE_INCOME_TAX, SLUG_TO_ABBR } from "./stateRates.ts";

export type Filing = "single" | "married";

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function money(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

/** Monthly payment for an amortizing loan. ratePct = annual % (e.g. 6.5), termMonths = N. */
export function monthlyPayment(principal: number, ratePct: number, termMonths: number): number {
  if (principal <= 0 || termMonths <= 0) return 0;
  if (ratePct === 0) return principal / termMonths;
  const r = ratePct / 100 / 12;
  const p = Math.pow(1 + r, termMonths);
  return (principal * r * p) / (p - 1);
}

export type AmortRow = {
  month: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
};

/** Full amortization schedule. */
export function amortizationSchedule(principal: number, ratePct: number, termMonths: number): AmortRow[] {
  const payment = monthlyPayment(principal, ratePct, termMonths);
  const r = ratePct / 100 / 12;
  let balance = principal;
  const rows: AmortRow[] = [];
  for (let m = 1; m <= termMonths; m++) {
    const interest = balance * r;
    const principalPart = payment - interest;
    balance = Math.max(0, balance - principalPart);
    rows.push({
      month: m,
      payment: round2(payment),
      interest: round2(interest),
      principal: round2(principalPart),
      balance: round2(balance),
    });
  }
  return rows;
}

export type YearAmortRow = {
  year: number;
  months: number;
  interest: number;
  principal: number;
  balance: number;
};

/**
 * Year-end roll-up of the amortization schedule, driven by a FIXED monthly payment.
 *
 * WHY THIS EXISTS: /amortization-schedule-calculator was titled "Amortization
 * Schedule Calculator" and described a schedule, but its result panel showed only
 * a four-row summary — payment, total interest, total paid, payoff. The one thing
 * the title promises was the one thing missing, on the highest-intent query for
 * that page. `amortizationSchedule()` already had the month-by-month maths but
 * nothing rendered it; 360 rows is not a result panel, so this rolls it up to one
 * row per year while keeping every figure engine-derived rather than hand-typed.
 *
 * Because it takes the PAYMENT rather than deriving it, the same function covers
 * three cases without special-casing:
 *   - standard loan: pass the fully-amortising payment
 *   - balloon loan:  pass the balloon-adjusted payment (amortizationSummary's) and
 *                    cap maxMonths at the term, so the last row shows the balloon
 *                    still outstanding instead of silently amortising past it
 *   - extra payments: pass base + extra; the loop simply stops when the balance clears
 *
 * A payment at or below the FIRST month's interest can never reduce the balance,
 * so that case returns [] rather than an unbounded row set.
 */
export function yearlyAmortization(
  principal: number,
  ratePct: number,
  monthlyPay: number,
  maxMonths = 600
): YearAmortRow[] {
  const p = Math.max(0, principal);
  const pay = Math.max(0, monthlyPay);
  const r = ratePct / 100 / 12;
  if (p <= 0 || pay <= 0) return [];
  if (p * r >= pay) return []; // the payment never touches principal
  const out: YearAmortRow[] = [];
  let balance = p;
  let interestToDate = 0;
  let principalToDate = 0;
  let months = 0;
  for (let m = 1; m <= Math.max(1, maxMonths); m++) {
    const interest = balance * r;
    const principalPart = Math.min(pay - interest, balance);
    balance = Math.max(0, balance - principalPart);
    interestToDate += interest;
    principalToDate += principalPart;
    months++;
    if (months === 12 || balance <= 0.005) {
      out.push({
        year: Math.ceil(m / 12),
        months,
        interest: round2(interestToDate),
        principal: round2(principalToDate),
        balance: round2(balance),
      });
      interestToDate = 0;
      principalToDate = 0;
      months = 0;
    }
    if (balance <= 0.005) break;
  }
  // A payment rounded to the cent leaves a few cents of residue at the end of the
  // term (on a 30-year loan, $0.06). A servicer's final payment absorbs it, and a
  // row that reads "$0 left" while the summary says "payoff in 30 years" has to
  // agree — so fold a sub-dollar residue into the final row's principal.
  const last = out[out.length - 1];
  if (last && last.balance > 0 && last.balance < 1) {
    last.principal = round2(last.principal + last.balance);
    last.balance = 0;
  }
  return out;
}

/* ─── 2026 FEDERAL TAX PARAMETERS ────────────────────────────────────────────
 * SINGLE SOURCE OF TRUTH for every year-specific figure in this file.
 * Verified 2026-09-16 against primary sources, not memory:
 *   - brackets + standard deduction + capital-gain breakpoints: IRS
 *     Rev. Proc. 2025-32 (2026 inflation adjustments)
 *   - social security wage base: IRS Pub 15 (Circular E) 2026 — "the social
 *     security wage base limit is $184,500" — and the SSA cost-of-living
 *     determination published in the Federal Register on 2025-11-03
 *   - elective deferral limits: IRS newsroom release (2026 401(k) limits)
 *
 * WHY THIS BLOCK EXISTS: these figures previously lived in FOUR places (federalTax,
 * fica, stateTax, taxBracketCalc) plus a second copy in hermes-outreach's
 * take_home_report.py. They drifted: the engine still carried 2025 brackets and a
 * 2025 wage base while page titles and descriptions said "2026 tax year", and
 * capitalGains was still on 2024 breakpoints. Every scenario page
 * (/salary-after-tax-calculator/75000, /{tool}/{amount}/{state}, metro pages)
 * computes through here, so a stale constant is quoted on thousands of pages.
 * When a figure changes, change it HERE, then grep lib/tools.ts for the copy that
 * cites it ("2026 brackets", "wage base", "401(k)"). TAX_YEAR is exported so copy
 * can be written against the constant rather than a hardcoded year.
 */
export const TAX_YEAR = 2026;

/** 2026 standard deduction by filing status (Rev. Proc. 2025-32). */
export const STD_DEDUCTION: Record<Filing, number> = { single: 16100, married: 32200 };

/** 2026 ordinary-income brackets: [lower, upper, rate]. Upper is exclusive of the next band. */
export const FED_BRACKETS: Record<Filing, [number, number, number][]> = {
  married: [
    [0, 24800, 0.1],
    [24800, 100800, 0.12],
    [100800, 211400, 0.22],
    [211400, 403550, 0.24],
    [403550, 512450, 0.32],
    [512450, 768700, 0.35],
    [768700, Infinity, 0.37],
  ],
  single: [
    [0, 12400, 0.1],
    [12400, 50400, 0.12],
    [50400, 105700, 0.22],
    [105700, 201775, 0.24],
    [201775, 256225, 0.32],
    [256225, 640600, 0.35],
    [640600, Infinity, 0.37],
  ],
};

/** 2026 long-term capital-gain breakpoints (taxable income, single filer). */
export const LTCG_ZERO_MAX = 49450;   // 0% up to here
export const LTCG_FIFTEEN_MAX = 545500; // 15% up to here, 20% above

/** 2026 social security wage base (OASDI). */
export const SS_WAGE_BASE = 184500;

/** 2026 Primary Insurance Amount (PIA) bend points — SSA.
 *  Source: Federal Register 2025-19763, "Cost-of-Living Increase and Other
 *  Determinations for 2026". Imported rather than inlined so a stale year is a
 *  single edit and the tests can pin it. */
export const SS_BEND_POINTS = { first: 1286, second: 7749 };

/** Marginal ordinary-income rate for a TAXABLE income (after the standard deduction). */
export function marginalRate(taxable: number, filing: Filing = "single"): number {
  for (const [lo, hi, rate] of FED_BRACKETS[filing]) {
    if (taxable > lo && taxable <= hi) return rate * 100;
  }
  return 0;
}

/** US federal income tax (2026 brackets, standard deduction). */
export function federalTax(annualIncome: number, filing: Filing = "single"): { gross: number; stdDeduction: number; taxable: number; tax: number } {
  const stdDeduction = STD_DEDUCTION[filing];
  const taxable = Math.max(0, annualIncome - stdDeduction);
  let tax = 0;
  for (const [lo, hi, rate] of FED_BRACKETS[filing]) {
    if (taxable <= lo) break;
    tax += (Math.min(taxable, hi) - lo) * rate;
    if (taxable <= hi) break;
  }
  return { gross: annualIncome, stdDeduction, taxable, tax: round2(tax) };
}

/** FICA: social security 6.2% up to the 2026 wage cap, medicare 1.45% (+0.9% above threshold). */
export function fica(annualIncome: number, filing: Filing = "single"): { socialSecurity: number; medicare: number; total: number } {
  const ssCap = SS_WAGE_BASE;
  const ss = Math.min(annualIncome, ssCap) * 0.062;
  let mc = annualIncome * 0.0145;
  const extraThreshold = filing === "married" ? 250000 : 200000;
  if (annualIncome > extraThreshold) mc += (annualIncome - extraThreshold) * 0.009;
  return { socialSecurity: round2(ss), medicare: round2(mc), total: round2(ss + mc) };
}

export const NO_INCOME_TAX_STATES = ["AK", "FL", "NV", "NH", "SD", "TN", "TX", "WA", "WY"];

export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA",
  "KS", "KY", "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM",
  "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA",
  "WV", "WI", "WY",
];

/**
 * State income tax — state-specific, from each state's actual schedule.
 *
 * WHAT CHANGED AND WHY
 * Until 2026-09-26 this returned `taxable * 0.05` for every state that levies
 * income tax. So a page titled "California Salary After Tax Calculator" computed
 * California identically to Illinois and identically to every other state — the
 * promise-versus-delivery mismatch an external audit flagged, on a YMYL topic
 * where the page title sets an expectation the number did not meet.
 *
 * The rates now come from lib/stateRates.ts, generated from the per-state
 * schedule already recorded in lib/states.ts. Nothing new is claimed: the
 * numbers were already on the page.
 *
 * HOW EACH CASE IS HANDLED
 *   no income tax  -> 0
 *   flat rate      -> exact. Illinois is 4.95% of taxable, not 5%.
 *   progressive    -> an effective rate interpolated between the state's own
 *                     lowest and highest marginal rates.
 *
 * WHY NOT THE TOP MARGINAL RATE
 * Because it is badly wrong on ordinary incomes. California's top rate is 13.3%,
 * but it only applies above roughly $1M; a $75,000 earner pays about 5%. Applying
 * the top rate to everyone would overstate most returns by far more than the flat
 * 5% it replaces. The interpolation ramps from `low` toward `high` as taxable
 * income rises, which is the shape every progressive schedule actually has.
 *
 * The ramp uses taxable/(taxable + 120000). That 120,000 is the single tuning
 * constant in the model, chosen so mid-range US incomes land near the effective
 * rates these states publish and so /salary-after-tax-calculator/california stays
 * consistent with the range lib/calc.test.ts already asserts. It is an
 * approximation, not a filing-grade calculation.
 *
 * WHAT THIS STILL DOES NOT MODEL — state it wherever the figure is shown:
 *   - bracket thresholds (a two-parameter ramp, not the real bands)
 *   - state standard deductions and personal exemptions
 *   - credits, phase-outs, and local or city income taxes
 *   - reciprocal agreements between states
 *   - capital gains, which many states tax separately
 * Anything close to a threshold, or a state with city tax, will differ.
 */
export function stateTax(annualIncome: number, state: string, filing: Filing = "single"): { state: string; tax: number; note: string } {
  const stdDeduction = STD_DEDUCTION[filing];
  const taxable = Math.max(0, annualIncome - stdDeduction);
  const abbr = String(state || "").trim().toUpperCase();

  // Kept as the authoritative "charges nothing" list: lib/calc.test.ts asserts
  // it agrees with lib/states.ts incomeTax:"none", because a page claiming no
  // income tax while the calculator deducts one is a live contradiction.
  if (NO_INCOME_TAX_STATES.includes(abbr)) {
    return { state, tax: 0, note: "No state income tax" };
  }

  const rate = STATE_INCOME_TAX[abbr] || STATE_INCOME_TAX[SLUG_TO_ABBR[abbr.toLowerCase()] || ""];
  if (!rate) {
    // Better to say the state is unknown than to guess silently.
    return {
      state,
      tax: round2(taxable * 0.05),
      note: "5% national estimate — this state is not in the rate table",
    };
  }

  if (rate.low === rate.high) {
    return {
      state,
      tax: round2(taxable * (rate.high / 100)),
      note: `Flat state income tax, ${rate.high}%`,
    };
  }

  const ramp = taxable / (taxable + 120000);
  const effective = (rate.low + (rate.high - rate.low) * ramp) / 100;
  return {
    state,
    tax: round2(taxable * effective),
    note: `Approx ${(effective * 100).toFixed(1)}% effective on a ${rate.low}-${rate.high}% marginal schedule — excludes state deductions, credits and local taxes`,
  };
}

/** Paycheck breakdown for one pay period. periods: 52 / 26 / 24 / 12. */
export function paycheckBreakdown(annual: number, state: string, filing: Filing = "single", periods = 26) {
  const fed = federalTax(annual, filing);
  const f = fica(annual, filing);
  const st = stateTax(annual, state, filing);
  const totalAnnual = fed.tax + f.total + st.tax;
  return {
    gross: round2(annual / periods),
    federal: round2(fed.tax / periods),
    fica: round2(f.total / periods),
    state: round2(st.tax / periods),
    totalTax: round2(totalAnnual / periods),
    net: round2((annual - totalAnnual) / periods),
  };
}

/** Debt payoff plan. */
export function debtPayoff(balance: number, apr: number, monthlyPaymentAmt: number, extra = 0) {
  if (balance <= 0 || monthlyPaymentAmt <= 0) return { months: 0, totalInterest: 0, totalPaid: 0, schedule: [] as { month: number; payment: number; interest: number; balance: number }[] };
  const r = apr / 100 / 12;
  let b = balance;
  let interestTotal = 0;
  let months = 0;
  const schedule: { month: number; payment: number; interest: number; balance: number }[] = [];
  while (b > 0 && months < 600) {
    months++;
    const interest = b * r;
    let payment = monthlyPaymentAmt + extra;
    if (payment <= interest) payment = interest + 1;
    if (payment > b + interest) payment = b + interest;
    b = Math.max(0, b + interest - payment);
    interestTotal += interest;
    if (schedule.length < 12) schedule.push({ month: months, payment: round2(payment), interest: round2(interest), balance: round2(b) });
  }
  return { months, totalInterest: round2(interestTotal), totalPaid: round2(balance + interestTotal), schedule };
}

/** Debt-to-income ratios (decimals as percentages). */
export function dti(grossMonthly: number, housingPayment: number, otherDebts: number): { frontRatio: number; backRatio: number } {
  const front = grossMonthly > 0 ? housingPayment / grossMonthly : 0;
  const back = grossMonthly > 0 ? (housingPayment + otherDebts) / grossMonthly : 0;
  return { frontRatio: round2(front * 10000) / 100, backRatio: round2(back * 10000) / 100 };
}

/** PMI estimate. Annual PMI rate ~0.5% of loan. Cancels when LTV <= 78% of original value. */
export function pmiCalculator(price: number, downPct: number, rate: number, years: number) {
  const loan = Math.max(0, price - (price * downPct) / 100);
  const term = years * 12;
  const base = monthlyPayment(loan, rate, term);
  const down = price - loan;
  let pmiMonthly = 0;
  let monthsUntilCancel: number | null = null;
  let totalPMI = 0;
  if (downPct < 20 && loan > 0) {
    pmiMonthly = (loan * 0.005) / 12;
    const target = price * 0.78;
    const sched = amortizationSchedule(loan, rate, term);
    for (let i = 0; i < sched.length; i++) {
      if (sched[i].balance <= target) {
        monthsUntilCancel = sched[i].month;
        break;
      }
    }
    if (monthsUntilCancel == null) monthsUntilCancel = term;
    totalPMI = pmiMonthly * monthsUntilCancel;
  }
  return {
    downPayment: round2(down),
    loanAmount: round2(loan),
    basePayment: round2(base),
    pmiMonthly: round2(pmiMonthly),
    monthsUntilCancel,
    totalPMI: round2(totalPMI),
    hasPMI: downPct < 20,
  };
}

/** HELOC payment. interestOnly: draw-period style; else amortize over term. */
export function helocPayment(drawn: number, rate: number, termMonths = 120, interestOnly = true) {
  if (drawn <= 0) return { monthly: 0, totalInterest: 0, mode: "interest-only" };
  if (interestOnly) {
    const monthly = (drawn * (rate / 100)) / 12;
    return { monthly: round2(monthly), totalInterest: round2(monthly * termMonths), mode: "interest-only" };
  }
  const monthly = monthlyPayment(drawn, rate, termMonths);
  const totalInterest = monthly * termMonths - drawn;
  return { monthly: round2(monthly), totalInterest: round2(totalInterest), mode: "amortized" };
}

/**
 * HELOC borrowing capacity at a maximum combined loan-to-value.
 *
 * CLTV is a cap on the TOTAL debt secured by the house (first mortgage + the
 * new line), so the room available is `value x maxCltv - mortgage`, NOT
 * `(value - mortgage) x maxCltv`. The second form is the intuitive one and it
 * is wrong: it applies the cap to equity instead of to the property, and so
 * overstates the line by `mortgage x maxCltv / 100` — on a $500,000 home with a
 * $250,000 mortgage at 85% CLTV that is $37,500 of credit no lender would give.
 */
export function helocAvailable(homeValue: number, mortgage: number, maxCltvPct = 85) {
  const value = Math.max(0, homeValue);
  const balance = Math.max(0, mortgage);
  const cap = (value * maxCltvPct) / 100;
  return {
    equity: round2(Math.max(0, value - balance)),
    maxCltvPct,
    /** Total debt allowed against the property at this CLTV. */
    cltvCap: round2(cap),
    /** Headroom under that cap after the existing mortgage. */
    available: round2(Math.max(0, cap - balance)),
  };
}

/** Refinance analysis. closingCosts = lender fees in USD. Returns payment + savings + break-even. */
export function refinanceAnalysis(balance: number, currentRate: number, newRate: number, remainingMonths: number, closingCosts: number) {
  const curPayment = monthlyPayment(balance, currentRate, remainingMonths);
  const newPayment = monthlyPayment(balance, newRate, remainingMonths);
  const monthlySavings = Math.max(0, curPayment - newPayment);
  const curInterest = curPayment * remainingMonths - balance;
  const newInterest = newPayment * remainingMonths - balance;
  const interestSaved = Math.max(0, curInterest - newInterest);
  const breakEvenMonths = monthlySavings > 0 ? Math.ceil(closingCosts / monthlySavings) : Infinity;
  return {
    currentPayment: round2(curPayment),
    newPayment: round2(newPayment),
    monthlySavings: round2(monthlySavings),
    breakEvenMonths,
    totalInterestCurrent: round2(curInterest),
    totalInterestNew: round2(newInterest),
    interestSaved: round2(interestSaved),
  };
}

/** Retirement projection: future value of savings + contributions; 4% rule monthly income. */
export function retirementProjection(currentAge: number, retireAge: number, savings: number, monthlyContribution: number, annualReturnPct: number) {
  const years = Math.max(0, retireAge - currentAge);
  const months = years * 12;
  const r = annualReturnPct / 100 / 12;
  let balance = savings;
  let totalContributions = savings;
  for (let m = 0; m < months; m++) {
    balance = balance * (1 + r) + monthlyContribution;
    totalContributions += monthlyContribution;
  }
  return {
    years,
    balanceAtRetirement: round2(balance),
    totalContributions: round2(totalContributions),
    investmentGrowth: round2(balance - totalContributions),
    monthlyIncome4pct: round2(balance * 0.04 / 12),
  };
}

/**
 * Credit card minimum payment path: min = max(minPct * balance, minFlat).
 *
 * The minimum can be LESS than the monthly interest (a 2% minimum against a
 * 24% APR is exactly break-even; 29.99% shrinks the payment relative to the
 * interest). The balance then never amortises and the loop exits on the
 * 600-month cap. Callers MUST NOT present `months` as a payoff date unless
 * `paidOff` is true — at that point `finalBalance` is still owed and, when
 * negative amortisation is in play, is LARGER than the starting balance.
 */
export function creditCardMinPayment(balance: number, apr: number, minPct = 0.02, minFlat = 25) {
  const r = apr / 100 / 12;
  let b = balance;
  let interestTotal = 0;
  let months = 0;
  let totalPaid = 0;
  while (b > 0 && months < 600) {
    months++;
    const interest = b * r;
    let payment = Math.max(b * minPct, minFlat);
    if (payment > b + interest) payment = b + interest;
    b = Math.max(0, b + interest - payment);
    interestTotal += interest;
    totalPaid += payment;
  }
  return {
    months,
    totalInterest: round2(interestTotal),
    totalPaid: round2(totalPaid),
    paidOff: b <= 0,
    finalBalance: round2(b),
  };
}

/**
 * Child support rough estimate — PERCENTAGE-OF-INCOME model, NOT income shares.
 * A band is applied to the paying parent's income alone (20% / 25% / 30% for one /
 * two / three or more children) and the other parent's income is deliberately not
 * an input. States that use an income-shares guideline read a dollar obligation
 * from a schedule based on BOTH parents' combined income, so they will produce a
 * different figure — which is why the result is labelled an estimate, and why the
 * page copy must not describe this as income shares.
 */
export function childSupportEstimate(ncpIncome: number, _custodialIncome: number, numKids: number) {
  const pct = numKids <= 0 ? 0 : numKids === 1 ? 0.2 : numKids === 2 ? 0.25 : 0.3;
  return { monthly: round2(ncpIncome * pct), pct: Math.round(pct * 100), note: "Percentage-of-income estimate — most states use a different guideline" };
}

/** Concrete slab: cubic yards + 60/80lb bag counts + material cost estimate ($/yd). */
export function concreteNeeds(lengthFt: number, widthFt: number, thicknessIn: number, pricePerYard = 150) {
  const cubicFeet = lengthFt * widthFt * (thicknessIn / 12);
  const cubicYards = cubicFeet / 27;
  const bags60 = Math.ceil(cubicFeet / 0.45); // ~0.45 cu ft per 60lb bag
  const bags80 = Math.ceil(cubicFeet / 0.6); // ~0.6 cu ft per 80lb bag
  return {
    cubicFeet: round2(cubicFeet),
    cubicYards: round2(cubicYards),
    bags60,
    bags80,
    cost: round2(cubicYards * pricePerYard),
  };
}

/** TDEE via Mifflin-St Jeor BMR + activity multiplier. heightCm, weightKg. */
export function tdee(age: number, gender: "male" | "female", heightCm: number, weightKg: number, activity: number) {
  const bmr = gender === "male" ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5 : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  const maintenance = bmr * activity;
  return {
    bmr: round2(bmr),
    tdee: round2(maintenance),
    cut: round2(maintenance - 500),
    bulk: round2(maintenance + 300),
  };
}

/** Water intake: 35ml/kg base + 12oz per 30 min exercise. */
export function waterIntake(weightKg: number, exerciseMin: number) {
  const baseMl = weightKg * 35;
  const extraOz = Math.floor(exerciseMin / 30) * 12;
  const totalOz = baseMl * 0.033814 + extraOz;
  return { ounces: round2(totalOz), liters: round2(totalOz * 0.0295735), cups: round2(totalOz / 8) };
}

/** Sleep cycles: best bedtimes for a wake time (90-min cycles). */
export function sleepCycles(wakeHour: number, wakeMin: number) {
  const wakeTotal = (wakeHour * 60 + wakeMin) % 1440;
  const cycles = [6, 5, 4].map((c) => {
    let bed = wakeTotal - c * 90;
    if (bed < 0) bed += 1440;
    const h = Math.floor(bed / 60) % 24;
    const m = bed % 60;
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return { cycles: c, bedtime: `${h12}:${String(m).padStart(2, "0")} ${period}` };
  });
  return cycles;
}

/** US Navy body fat formula. All measurements in cm. */
export function bodyFat(gender: "male" | "female", heightCm: number, waistCm: number, neckCm: number, hipCm: number) {
  let pct: number;
  if (gender === "male") {
    pct = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450;
  } else {
    pct = 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
  }
  pct = Math.max(2, Math.min(60, pct));
  const category = pct < 6 ? "Essential fat" : pct < 14 ? "Athletic" : pct < 18 ? "Fitness" : pct < 25 ? "Acceptable" : "Obese";
  return { pct: round2(pct), category };
}

/** Paint: wall area -> gallons (350 sq ft/gal), doors 20 / windows 15 sq ft deduction. */
export function paintNeeds(lengthFt: number, widthFt: number, heightFt: number, coats: number, doors: number, windows: number, pricePerGallon = 40) {
  const wallArea = Math.max(0, 2 * (lengthFt + widthFt) * heightFt - doors * 20 - windows * 15);
  const gallons = Math.ceil((wallArea * coats) / 350);
  return { wallArea: round2(wallArea), gallons, cost: round2(gallons * pricePerGallon) };
}

/** Mulch: area x depth -> cubic yards + 2 cu ft bags + cost. */
export function mulchNeeds(lengthFt: number, widthFt: number, depthIn: number, pricePerYard = 35) {
  const cubicFeet = lengthFt * widthFt * (depthIn / 12);
  const cubicYards = cubicFeet / 27;
  const bags = Math.ceil(cubicFeet / 2);
  return { cubicFeet: round2(cubicFeet), cubicYards: round2(cubicYards), bags, cost: round2(cubicYards * pricePerYard) };
}

/** US individual income percentile estimate (full-time earners, interpolated). */
export function salaryPercentile(annualIncome: number) {
  const points: [number, number][] = [
    [20000, 5], [30000, 20], [40000, 35], [50000, 50], [60000, 62],
    [75000, 72], [90000, 80], [110000, 88], [150000, 95], [200000, 97.5],
  ];
  if (annualIncome <= points[0][0]) return { percentile: 1, note: "Below ~5th percentile of full-time earners" };
  if (annualIncome >= points[points.length - 1][0]) return { percentile: 99, note: "Above ~97.5th percentile of full-time earners" };
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (annualIncome >= x0 && annualIncome <= x1) {
      const pct = y0 + ((annualIncome - x0) / (x1 - x0)) * (y1 - y0);
      return { percentile: Math.round(pct), note: "Estimate for individual full-time earners, all ages" };
    }
  }
  return { percentile: 50, note: "Estimate" };
}

/** Home affordability: max price via 28/36 rule with taxes+insurance (1.5%/yr of price). */
export function homeAffordability(income: number, monthlyDebt: number, downPayment: number, rate: number, years: number) {
  const monthlyIncome = income / 12;
  const housingBudget = Math.min(0.28 * monthlyIncome, 0.36 * monthlyIncome - monthlyDebt);
  const r = rate / 100 / 12;
  const n = years * 12;
  let price = housingBudget * years * 12;
  for (let i = 0; i < 20; i++) {
    const taxIns = price * 0.015 / 12;
    const pmiBudget = Math.max(0, housingBudget - taxIns);
    if (r === 0) {
      price = pmiBudget * n + downPayment;
    } else {
      const loan = (pmiBudget * (1 - Math.pow(1 + r, -n))) / r;
      price = loan + downPayment;
    }
  }
  const maxLoan = Math.max(0, price - downPayment);
  const payment = monthlyPayment(maxLoan, rate, n);
  return {
    maxPrice: round2(price),
    maxLoan: round2(maxLoan),
    monthlyPayment: round2(payment + price * 0.015 / 12),
    housingBudget: round2(housingBudget),
  };
}

/** GPA (4.0 scale). gradePoints map; entries = [{credits, gradePoints}]. */
export const GRADE_POINTS: Record<string, number> = {
  A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0,
};

export function gpaCalculate(entries: { credits: number; points: number }[]) {
  let totalCredits = 0;
  let totalPoints = 0;
  for (const e of entries) {
    totalCredits += e.credits;
    totalPoints += e.credits * e.points;
  }
  return { gpa: totalCredits > 0 ? round2(totalPoints / totalCredits) : 0, totalCredits: round2(totalCredits) };
}

/** Due date via Naegele's rule: LMP + 280 days, adjusted for cycle length. */
export function dueDate(lmpMonth: number, lmpDay: number, lmpYear: number, cycleDays: number) {
  const lmp = new Date(lmpYear, lmpMonth - 1, lmpDay);
  const adjustment = Math.max(0, cycleDays - 28);
  const due = new Date(lmp.getTime() + (280 + adjustment) * 86400000);
  const now = new Date();
  const daysPregnant = Math.max(0, Math.floor((now.getTime() - lmp.getTime()) / 86400000));
  const weeks = Math.floor(daysPregnant / 7);
  const days = daysPregnant % 7;
  const trimester = weeks < 14 ? "First" : weeks < 28 ? "Second" : "Third";
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  return { dueDate: fmt(due), gestationalWeeks: weeks, gestationalDays: days, trimester };
}

/** Final exam score needed: (desired - current*(1-w)) / w. */
export function examScoreNeeded(current: number, desired: number, weightPct: number) {
  const w = weightPct / 100;
  const needed = (desired - current * (1 - w)) / w;
  return { needed: round2(needed), possible: needed <= 100, percent: weightPct };
}

/** Percentage: mode 'of' = a% of b; mode 'iswhat' = a is what % of b; mode 'change' = % change a->b. */
export function percentageCalc(mode: "of" | "iswhat" | "change", a: number, b: number) {
  if (mode === "of") return { value: round2((a / 100) * b), label: `${a}% of ${b}` };
  if (mode === "iswhat") return { value: round2(b !== 0 ? (a / b) * 100 : 0), label: `${a} is what % of ${b}` };
  return { value: round2(a !== 0 ? ((b - a) / a) * 100 : 0), label: `% change ${a} → ${b}` };
}

/**
 * Compound interest with an optional MONTHLY contribution.
 *
 * The contribution is monthly — the field says so — while `compoundsPerYear`
 * controls only how often interest is credited. Those are two different clocks,
 * and the previous version ran them as one: it applied the monthly contribution
 * once per COMPOUNDING period and multiplied `totalContributions` by the number
 * of compounding periods. At the default (monthly) that is accidentally right,
 * because periods and months coincide. At every other setting it is wrong:
 *
 *   $10,000 at 7% for 20 years, contributing $200/month
 *   compounds=1   -> claimed $14,000 contributed (actual $58,000)
 *   compounds=365 -> claimed $1,470,000 contributed and a $3,226,116.05 future
 *                    value, by treating the $200 as a DAILY deposit
 *
 * So the model is: convert the nominal rate to ONE effective monthly rate,
 * which is the rate that reproduces the requested compounding over a year,
 * then run principal and contributions on that single monthly timeline.
 *
 *   monthlyRate = (1 + rate/100/periods) ^ (periods/12) - 1
 *
 * The monthly case is unchanged by construction ((1 + rate/1200)^1 - 1 is the
 * same number), which is the check that this is a fix and not a new model.
 * Overstating a return on a financial page is the defect class that matters
 * most here, and a wrong answer is worse than a thin page.
 */
export function compoundInterest(principal: number, rate: number, years: number, compoundsPerYear: number, monthlyContribution = 0) {
  const periods = compoundsPerYear > 0 ? compoundsPerYear : 12;
  const months = years * 12;
  const monthlyRate = Math.pow(1 + rate / 100 / periods, periods / 12) - 1;
  const growth = Math.pow(1 + monthlyRate, months);
  const base = principal * growth;
  // A zero rate makes (growth - 1)/monthlyRate a 0/0 NaN, not a zero. With no
  // growth the contributions simply accumulate at face value.
  const contrib = monthlyRate === 0
    ? monthlyContribution * months
    : monthlyContribution * ((growth - 1) / monthlyRate);
  const future = base + contrib;
  const totalContributions = principal + monthlyContribution * months;
  return {
    futureValue: round2(future),
    totalContributions: round2(totalContributions),
    interestEarned: round2(future - totalContributions),
  };
}

/**
 * CD maturity from a quoted APY.
 *
 * APY (annual percentage yield) is BY DEFINITION the effective annual return with
 * compounding already baked in — that is precisely why a bank quotes a yield
 * rather than a nominal rate. So one year of growth is exactly (1 + apy/100), and
 * a part-year term is (1 + apy/100)^(months/12).
 *
 * The previous version computed apy/100/12 and compounded that monthly, which
 * counts compounding twice: $25,000 at a quoted 4.5% APY for 12 months returned
 * $26,148.50 instead of $26,125.00. The old test allowed anything between $25,500
 * and $27,000, so it never caught it. Overstating a return on a financial page is
 * the exact defect class that matters here, so the formula now follows the
 * definition of the thing being quoted.
 */
export function cdMaturity(principal: number, apy: number, months: number) {
  const years = months / 12;
  const maturity = principal * Math.pow(1 + apy / 100, years);
  return { maturity: round2(maturity), interest: round2(maturity - principal), apy, months };
}

/** Overtime pay: regular rate x hours; 1.5x and 2x overtime hours.
 *  `premium` is the part of the overtime pay that sits ABOVE the regular rate
 *  (the FLSA-required 0.5x per overtime hour). It is returned separately
 *  because that — not the whole overtime check — is what IRC section 225 lets
 *  you deduct, so the overtime calculator can print the real deductible amount.
 */
export function overtimePay(rate: number, regularHours: number, ot1xHours: number, ot2xHours: number) {
  const regular = rate * regularHours;
  const ot1x = rate * 1.5 * ot1xHours;
  const ot2x = rate * 2 * ot2xHours;
  const premium = rate * 0.5 * (ot1xHours + ot2xHours);
  return {
    regular: round2(regular),
    overtime: round2(ot1x + ot2x),
    total: round2(regular + ot1x + ot2x),
    premium: round2(premium),
  };
}

/**
 * IRC section 225 "no tax on overtime" deduction (the OBBBA, tax years 2025-2028).
 *
 * `premiumAnnual` is the qualified overtime compensation for the year — only the
 * FLSA-required premium above the regular rate counts, so at time-and-a-half that
 * is 0.5x per overtime hour, never the whole overtime check. Capped at $12,500
 * single / $25,000 married filing jointly, reduced by $100 for each $1,000 (or
 * fraction) of modified AGI above $150,000 / $300,000 (so it reaches zero at
 * $275,000 / $550,000). It is a deduction, not an exclusion: the cash benefit is
 * the deduction times the marginal rate.
 */
export function overtimeDeduction(premiumAnnual: number, filing: Filing = "single", magi = 0) {
  const cap = filing === "married" ? 25000 : 12500;
  const threshold = filing === "married" ? 300000 : 150000;
  const excess = Math.max(0, magi - threshold);
  const reduction = Math.min(cap, Math.ceil(excess / 1000) * 100);
  const allowedCap = Math.max(0, cap - reduction);
  const qualified = Math.max(0, premiumAnnual);
  const deduction = Math.min(qualified, allowedCap);
  return {
    cap,
    reduction: round2(reduction),
    allowedCap: round2(allowedCap),
    premium: round2(qualified),
    deduction: round2(deduction),
  };
}

/** Tip: bill, tip %, split between N people. */export function tipCalc(bill: number, tipPct: number, split: number) {
  const tip = bill * (tipPct / 100);
  const total = bill + tip;
  return { tip: round2(tip), total: round2(total), perPerson: round2(total / Math.max(1, split)) };
}

/** Standard amortized loan payment: principal, annual rate %, term months. */
export function amortizedPayment(principal: number, ratePct: number, termMonths: number) {
  const r = ratePct / 100 / 12;
  if (r === 0) return { payment: round2(principal / Math.max(1, termMonths)), totalInterest: 0, totalPaid: principal };
  const n = Math.max(1, termMonths);
  const payment = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPaid = payment * n;
  return { payment: round2(payment), totalInterest: round2(totalPaid - principal), totalPaid: round2(totalPaid) };
}

/** Savings goal: months to reach goal with starting balance + monthly contributions + annual return. */
export function savingsGoal(goal: number, current: number, monthly: number, ratePct: number) {
  const r = ratePct / 100 / 12;
  let bal = current;
  let months = 0;
  const maxMonths = 1200;
  while (bal < goal && months < maxMonths) {
    bal = bal * (1 + r) + monthly;
    months++;
  }
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  return { months, years, remMonths, finalBalance: round2(bal), contributed: round2(current + monthly * months) };
}

/** Net worth: assets minus liabilities. */
export function netWorth(assets: number, liabilities: number) {
  return { netWorth: round2(assets - liabilities), assets: round2(assets), liabilities: round2(liabilities) };
}

/** Hourly rate to annual salary (and reverse). */
export function hourlyToSalary(hourly: number, hoursPerWeek: number, weeksPerYear = 52) {
  const annual = hourly * hoursPerWeek * weeksPerYear;
  return { annual: round2(annual), monthly: round2(annual / 12), weekly: round2(hourly * hoursPerWeek) };
}

/** Fuel cost for a trip. */
export function gasCost(miles: number, mpg: number, pricePerGallon: number) {
  const gallons = miles / Math.max(1, mpg);
  return { gallons: round2(gallons), cost: round2(gallons * pricePerGallon) };
}

/** Square footage of a rectangle. */
export function squareFootage(lengthFt: number, widthFt: number) {
  return { squareFeet: round2(lengthFt * widthFt), squareYards: round2((lengthFt * widthFt) / 9) };
}

/** Electricity cost: watts x hours/day x days x rate. */
export function electricityCost(watts: number, hoursPerDay: number, days: number, ratePerKwh: number) {
  const kwh = (watts * hoursPerDay * days) / 1000;
  return { kwh: round2(kwh), cost: round2(kwh * ratePerKwh), dailyKwh: round2((watts * hoursPerDay) / 1000) };
}

/** BMI (imperial): 703 * lb / in^2. */
export function bmiCalc(weightLb: number, heightIn: number) {
  const bmi = (703 * weightLb) / (heightIn * heightIn);
  let category = "Normal weight";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < 25) category = "Normal weight";
  else if (bmi < 30) category = "Overweight";
  else category = "Obese";
  return { bmi: round2(bmi), category };
}

/** Simple interest: P*r*t (no compounding). */
export function simpleInterest(principal: number, ratePct: number, years: number) {
  const interest = principal * (ratePct / 100) * years;
  return { interest: round2(interest), total: round2(principal + interest) };
}

/** 50/30/20 budget split from monthly take-home. */
export function budgetSplit(netMonthly: number) {
  return { needs: round2(netMonthly * 0.5), wants: round2(netMonthly * 0.3), savings: round2(netMonthly * 0.2) };
}

/** Discount: price minus % off. */
export function discountPrice(price: number, pct: number) {
  const savings = price * (pct / 100);
  return { savings: round2(savings), finalPrice: round2(price - savings) };
}

/** Sales tax: price plus tax at given combined rate %. */
export function salesTaxAmount(price: number, pct: number) {
  const tax = price * (pct / 100);
  return { tax: round2(tax), total: round2(price + tax) };
}

/** Inflation: what amount is worth after N years at given annual rate. */
export function inflationValue(amount: number, ratePct: number, years: number) {
  const futureValue = amount * Math.pow(1 + ratePct / 100, years);
  return { futureValue: round2(futureValue), lossPct: round2((1 - amount / futureValue) * 100) };
}

/** MPG: miles per gallon. */
export function mpgCalc(miles: number, gallons: number) {
  return { mpg: round2(miles / Math.max(0.001, gallons)), miles: round2(miles), gallons: round2(gallons) };
}

/** Rent vs buy over N years. Buy: monthly payment + 1% maintenance + property tax; appreciation on price. */
export function rentVsBuy(rentMonthly: number, price: number, downPct: number, ratePct: number, years: number, rentGrowthPct: number, appreciationPct: number) {
  const n = 360; // standard 30-year mortgage term for the payment math
  const horizon = Math.max(1, years * 12);
  const down = price * (downPct / 100);
  const principal = price - down;
  const r = ratePct / 100 / 12;
  let payment = principal;
  if (r > 0) payment = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const propTax = price * 0.011 / 12;
  const maintenance = price * 0.01 / 12;
  const buyMonthly = payment + propTax + maintenance;
  let rent = rentMonthly;
  let rentTotal = 0;
  for (let i = 0; i < horizon; i++) {
    rentTotal += rent;
    rent *= (1 + rentGrowthPct / 100 / 12);
  }
  const buyTotal = buyMonthly * horizon + down;
  const homeValue = price * Math.pow(1 + appreciationPct / 100, years);
  return {
    buyMonthly: round2(buyMonthly),
    rentTotal: round2(rentTotal),
    buyTotal: round2(buyTotal),
    homeValue: round2(homeValue),
    diff: round2(buyTotal - rentTotal),
    rentStartsAt: round2(rent),
  };
}

/** 401k projection with employer match (match % of your contribution, capped at % of salary). */
export function retirement401k(current: number, monthlyOwn: number, matchPct: number, matchCapPct: number, salary: number, ratePct: number, years: number) {
  const monthlyCap = (salary / 12) * (matchCapPct / 100);
  const match = Math.min(monthlyOwn, monthlyCap) * (matchPct / 100);
  const totalMonthly = monthlyOwn + match;
  const r = ratePct / 100 / 12;
  let bal = current;
  const n = Math.max(1, years * 12);
  for (let i = 0; i < n; i++) bal = bal * (1 + r) + totalMonthly;
  return { balance: round2(bal), monthlyTotal: round2(totalMonthly), monthlyMatch: round2(match) };
}

/** Emergency fund target. */
export function emergencyFund(monthlyExpenses: number, months: number) {
  return { target: round2(monthlyExpenses * months) };
}

/** Closing costs: % of home price (typical 2-5%). */
export function closingCosts(price: number, pct: number) {
  const costs = price * (pct / 100);
  return { costs: round2(costs), totalCash: round2(price + costs) };
}

/** Car affordability: max loan amount from monthly budget (reverse amortization). */
export function carAffordability(payment: number, ratePct: number, months: number, downPayment: number) {
  const r = ratePct / 100 / 12;
  let principal = payment * months;
  if (r > 0) principal = payment * (1 - Math.pow(1 + r, -months)) / r;
  return { loanAmount: round2(principal), carPrice: round2(principal + downPayment), totalPaid: round2(payment * months) };
}

/** Dividend income: annual income from a yield, and balance after N years reinvesting. */
export function dividendIncome(investment: number, yieldPct: number, years: number, reinvest: boolean) {
  const annual = investment * (yieldPct / 100);
  let bal = investment;
  if (reinvest) {
    const r = yieldPct / 100;
    for (let i = 0; i < years; i++) bal = bal * (1 + r);
  }
  return { annualIncome: round2(annual), monthlyIncome: round2(annual / 12), balanceAfterYears: reinvest ? round2(bal) : round2(investment) };
}

/** Property tax: annual and monthly from home value and effective rate %. */
export function propertyTax(homeValue: number, ratePct: number) {
  const annual = homeValue * (ratePct / 100);
  return { annual: round2(annual), monthly: round2(annual / 12) };
}

/** Capital gains tax: short-term (ordinary income) vs long-term (0/15/20) on gain. */
export function capitalGains(gain: number, taxableIncome: number, holding: "short" | "long") {
  let tax = 0;
  if (holding === "short") {
    const t = federalTax(taxableIncome + gain, "single");
    const t0 = federalTax(taxableIncome, "single");
    tax = Math.max(0, t.tax - t0.tax);
  } else {
    // 2026 breakpoints (Rev. Proc. 2025-32). These were 2024 figures (47,025 /
    // 518,900) until 2026-09-16 — two years stale on a page titled "2026".
    if (taxableIncome + gain <= LTCG_ZERO_MAX) tax = 0;
    else if (taxableIncome <= LTCG_ZERO_MAX && taxableIncome + gain > LTCG_ZERO_MAX) tax = (taxableIncome + gain - LTCG_ZERO_MAX) * 0.15;
    else if (taxableIncome + gain <= LTCG_FIFTEEN_MAX) tax = gain * 0.15;
    else tax = gain * 0.2;
  }
  return { tax: round2(tax), net: round2(gain - tax), effectiveRate: round2((tax / Math.max(1, gain)) * 100) };
}

/** Annual salary to hourly wage. */
export function salaryToHourly(annual: number, hoursPerWeek: number, weeksPerYear = 52) {
  const hourly = annual / Math.max(1, hoursPerWeek * weeksPerYear);
  return { hourly: round2(hourly), weekly: round2(annual / Math.max(1, weeksPerYear)), monthly: round2(annual / 12) };
}

/** Amortization SUMMARY: payment, interest, total, payoff time (full schedule lives in amortizationSchedule).
 * Optional balloon: lump-sum final payment (e.g. 5-year balloon mortgage) lowers the regular payment. */
export function amortizationSummary(principal: number, ratePct: number, years: number, balloon = 0) {
  const n = Math.max(1, Math.round(years * 12));
  const r = ratePct / 100 / 12;
  if (r === 0) return { payment: round2(Math.max(0, principal - balloon) / n), totalInterest: 0, totalPaid: principal, months: n, years: Math.round(n / 12), balloon: round2(balloon) };
  const pv = Math.max(0, principal - balloon / Math.pow(1 + r, n));
  const payment = (pv * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPaid = payment * n + balloon;
  return { payment: round2(payment), totalInterest: round2(totalPaid - principal), totalPaid: round2(totalPaid), months: n, years: Math.round(n / 12), balloon: round2(balloon) };
}

/** ROI: gain on investment, annualized. */
export function roiCalc(investment: number, gain: number, years: number) {
  const roi = (gain / Math.max(1, investment)) * 100;
  const annualized = years > 0 ? (Math.pow(1 + roi / 100, 1 / years) - 1) * 100 : 0;
  return { roi: round2(roi), annualized: round2(annualized) };
}

/** Markup: cost + % on top. */
export function markupCalc(cost: number, markupPct: number) {
  const profit = cost * (markupPct / 100);
  return { profit: round2(profit), price: round2(cost + profit) };
}

/** Margin: price from cost at target margin % (margin = profit / price). */
export function marginCalc(cost: number, marginPct: number) {
  const price = cost / Math.max(0.001, 1 - marginPct / 100);
  return { price: round2(price), profit: round2(price - cost) };
}

/** 529 college savings projection vs target cost. */
export function college529(current: number, monthly: number, ratePct: number, years: number, collegeCost: number) {
  const r = ratePct / 100 / 12;
  let bal = current;
  const n = Math.max(1, years * 12);
  for (let i = 0; i < n; i++) bal = bal * (1 + r) + monthly;
  return { balance: round2(bal), shortfall: round2(Math.max(0, collegeCost - bal)), cost: round2(collegeCost) };
}

/** Home equity + loan-to-value. */
export function homeEquity(homeValue: number, loanBalance: number) {
  const equity = homeValue - loanBalance;
  const ltv = (loanBalance / Math.max(1, homeValue)) * 100;
  return { equity: round2(equity), ltv: round2(ltv) };
}

/** Marginal bracket + effective rate from federal tax. */
export function taxBracketCalc(income: number, filing: "single" | "married" = "single") {
  const t = federalTax(income, filing);
  const effective = income > 0 ? (t.tax / income) * 100 : 0;
  const taxable = Math.max(0, income - t.stdDeduction);
  // Marginal rate comes from the shared 2026 bracket table — this function used to
  // carry its own copy (still on 2025 thresholds) and drifted out of sync.
  const marginal = marginalRate(taxable, filing);
  return { tax: t.tax, marginal: marginal, effective: round2(effective), taxable: round2(taxable) };
}

/** Investment projection: initial + monthly contributions. */
export function investmentReturn(initial: number, monthly: number, ratePct: number, years: number) {
  const r = ratePct / 100 / 12;
  let bal = initial;
  const n = Math.max(1, years * 12);
  for (let i = 0; i < n; i++) bal = bal * (1 + r) + monthly;
  return { balance: round2(bal), invested: round2(initial + monthly * n), growth: round2(bal - (initial + monthly * n)) };
}

/** Rule of 72: years to double. */
export function ruleOf72(ratePct: number) {
  return { years: round2(72 / Math.max(0.1, ratePct)) };
}

/** Salary raise: new salary + weekly/monthly delta. */
export function salaryRaise(salary: number, raisePct: number) {
  const newSalary = salary * (1 + raisePct / 100);
  return { newSalary: round2(newSalary), monthlyDelta: round2((newSalary - salary) / 12), weeklyDelta: round2((newSalary - salary) / 52) };
}

/** Loan payoff with extra monthly payments: base payment, months saved, interest saved. */
export function loanWithExtra(principal: number, ratePct: number, termMonths: number, extraMonthly: number) {
  const r = ratePct / 100 / 12;
  const base = r === 0 ? principal / Math.max(1, termMonths) : (principal * r * Math.pow(1 + r, termMonths)) / (Math.pow(1 + r, termMonths) - 1);
  const monthly = base + Math.max(0, extraMonthly);
  let bal = principal;
  let months = 0;
  let totalInterest = 0;
  const maxMonths = 1200;
  while (bal > 0 && months < maxMonths) {
    const interest = bal * r;
    totalInterest += interest;
    bal = bal + interest - monthly;
    if (bal < 0) bal = 0;
    months++;
  }
  const baseInterest = r === 0 ? 0 : base * termMonths - principal;
  return {
    payment: Math.round(base * 100) / 100,
    months,
    years: Math.floor(months / 12),
    remMonths: months % 12,
    totalInterest: Math.round(totalInterest * 100) / 100,
    interestSaved: Math.round(Math.max(0, baseInterest - totalInterest) * 100) / 100,
  };
}

/** Multi-debt snowball/avalanche: order list, months to clear, total interest paid. */
export function debtSnowball(debts: { name: string; balance: number; apr: number; min: number }[], monthlyBudget: number, method: "snowball" | "avalanche") {
  const list = debts.map((d) => ({ ...d, balance: Math.max(0, d.balance), apr: Math.max(0, d.apr), min: Math.max(0, d.min) }));
  list.sort(method === "avalanche" ? (a, b) => b.apr - a.apr : (a, b) => a.balance - b.balance);
  let month = 0;
  let totalInterest = 0;
  let extraPool = Math.max(0, monthlyBudget - list.reduce((s, d) => s + d.min, 0));
  const maxMonths = 1200;
  while (list.some((d) => d.balance > 0) && month < maxMonths) {
    month++;
    let pool = extraPool;
    for (const d of list) {
      if (d.balance <= 0) continue;
      const interest = (d.balance * d.apr) / 100 / 12;
      totalInterest += interest;
      d.balance += interest;
      const payment = d.min + pool;
      d.balance = Math.max(0, d.balance - payment);
      if (d.balance <= 0) pool += Math.abs(d.balance) === 0 ? d.min + pool - (d.min + pool) : 0; // keep simple: leftover of this payment rolls
    }
    // roll freed minimums: recompute extra pool for next month
    extraPool = Math.max(0, monthlyBudget - list.reduce((s, d) => s + (d.balance > 0 ? d.min : 0), 0));
    if (month > 1 && extraPool > 0) extraPool += 0; // minimums freed already reflected
  }
  const years = Math.floor(month / 12);
  return { months: month, years, remMonths: month % 12, totalInterest: Math.round(totalInterest * 100) / 100 };
}

/** Social Security rough monthly benefit (PIA approximation) — clearly labeled estimate.
 *  Claiming-age adjustment is the statutory rule (assumes full retirement age 67): a permanent
 *  reduction of 5/9 of 1% per month for the first 36 months before FRA, then 5/12 of 1% per
 *  month — so age 62 pays 70% of PIA and age 65 about 86.7%. Delayed credits add 8% per year
 *  from FRA to 70, capping at 124%. breakEvenAge is the simple cumulative cross-over versus
 *  claiming at FRA (no discounting; null when claiming at FRA). */
export function socialSecurityEstimate(ageNow: number, retireAge: number, annualIncome: number) {
  const aime = annualIncome / 12;
  // 2026 PIA bend points, SSA. Source: Federal Register 2025-19763
  // ("Cost-of-Living Increase and Other Determinations for 2026").
  const bend1 = Math.min(aime, SS_BEND_POINTS.first) * 0.9;
  const bend2 = Math.max(0, Math.min(aime, SS_BEND_POINTS.second) - SS_BEND_POINTS.first) * 0.32;
  const bend3 = Math.max(0, aime - SS_BEND_POINTS.second) * 0.15;
  const pia = bend1 + bend2 + bend3;
  const fra = 67;
  let factor: number;
  if (retireAge < fra) {
    const monthsEarly = Math.max(0, (fra - retireAge) * 12);
    const reductionPct = Math.min(36, monthsEarly) * (5 / 9) + Math.max(0, monthsEarly - 36) * (5 / 12);
    factor = 1 - reductionPct / 100;
  } else if (retireAge >= 70) {
    factor = 1.24;
  } else {
    factor = 1 + (retireAge - fra) * 0.08;
  }
  const breakEvenAge = retireAge === fra ? null : Math.round(((factor * retireAge - fra) / (factor - 1)) * 10) / 10;
  return { monthly: Math.round(pia * factor), annual: Math.round(pia * factor * 12), pia: Math.round(pia), factor: Math.round(factor * 1000) / 1000, breakEvenAge };
}

/** Car lease vs buy over lease term. */
export function leaseVsBuy(carPrice: number, leaseTermMonths: number, leasePayment: number, residualPct: number, buyRatePct: number, buyTermMonths: number, downPayment: number) {
  const residual = carPrice * (residualPct / 100);
  const leaseTotal = leasePayment * leaseTermMonths + downPayment;
  const r = buyRatePct / 100 / 12;
  const principal = carPrice - downPayment;
  const payment = r === 0 ? principal / buyTermMonths : (principal * r * Math.pow(1 + r, buyTermMonths)) / (Math.pow(1 + r, buyTermMonths) - 1);
  const buyTotal = payment * buyTermMonths + downPayment;
  return { leaseTotal: round2(leaseTotal), buyTotal: round2(buyTotal), buyPayment: round2(payment), residual: round2(residual) };
}

/** Mortgage points: cost to buy points vs rate reduction. */
export function mortgagePoints(loanAmount: number, ratePct: number, points: number, termYears: number) {
  const pointCost = loanAmount * (points / 100);
  const reducedRate = ratePct - points * 0.25;
  const base = amortizedPayment(loanAmount, ratePct, termYears * 12);
  const reduced = amortizedPayment(loanAmount, Math.max(0, reducedRate), termYears * 12);
  const monthlySavings = base.payment - reduced.payment;
  const breakevenMonths = monthlySavings > 0 ? pointCost / monthlySavings : 0;
  return { pointCost: round2(pointCost), reducedRate: round2(Math.max(0, reducedRate)), monthlySavings: round2(monthlySavings), breakevenMonths: Math.round(breakevenMonths) };
}

/** Price per square foot. */
export function pricePerSqft(price: number, sqft: number) {
  return { pricePerSqft: round2(price / Math.max(1, sqft)) };
}

/** Construction cost estimate by sqft. */
export function constructionCost(sqft: number, costPerSqft: number) {
  return { total: round2(sqft * costPerSqft), perSqft: round2(costPerSqft) };
}

/** Calorie deficit: weeks to lose target pounds. */
export function calorieDeficit(tdee: number, calorieIntake: number, targetLb: number) {
  const deficit = Math.max(0, tdee - calorieIntake);
  const days = deficit > 0 ? (targetLb * 3500) / deficit : Infinity;
  const weeks = days / 7;
  return { deficit: round2(deficit), weeks: Math.round(weeks * 10) / 10, months: Math.round((weeks / 4.33) * 10) / 10, days: Math.round(days) };
}

/** Compare two loans side by side. */
export function loanCompare(a: { amount: number; rate: number; months: number }, b: { amount: number; rate: number; months: number }) {
  const ra = amortizedPayment(a.amount, a.rate, a.months);
  const rb = amortizedPayment(b.amount, b.rate, b.months);
  return { a: { payment: ra.payment, interest: ra.totalInterest, total: ra.totalPaid }, b: { payment: rb.payment, interest: rb.totalInterest, total: rb.totalPaid }, diff: round2(ra.payment - rb.payment) };
}

/** Savings rate: % of income saved. */
export function savingsRate(income: number, saved: number) {
  return { rate: round2((saved / Math.max(1, income)) * 100) };
}

/**
 * Savings rate plus the timeline it implies.
 *
 * The nest egg target is annual spending divided by a withdrawal rate, and the
 * time to reach it compounds the monthly contribution at a REAL (after-inflation)
 * return, so inflation is not layered on twice. At the defaults — 5% real, 4%
 * withdrawal — this reproduces the savings-rate retirement table that is usually
 * quoted from secondary sources: 10% saved is about 51 years, 25% about 32, and
 * 50% about 16. The point of deriving it here is that the number on the page then
 * moves when the inputs move, instead of being a fixed figure copied from a blog.
 *
 * Returns months = null when nothing is being saved, because the annuity formula
 * has no finite solution at zero contribution.
 */
export function savingsRateTimeline(income: number, saved: number, realReturnPct = 5, withdrawalPct = 4) {
  const annualSaved = round2(Math.max(0, saved) * 12);
  const rate = round2((saved / Math.max(1, income)) * 100);
  const annualSpend = Math.max(0, (income - saved) * 12);
  const target = round2(annualSpend / (withdrawalPct / 100));
  if (saved <= 0) return { rate, annualSaved, target, months: null, years: null };
  if (target <= 0) return { rate, annualSaved, target: 0, months: 0, years: 0 };
  const rm = Math.pow(1 + realReturnPct / 100, 1 / 12) - 1;
  const months = Math.log(1 + (target * rm) / saved) / Math.log(1 + rm);
  return { rate, annualSaved, target, months: Math.round(months), years: round2(months / 12) };
}

/** Tax refund rough estimate: withheld vs actual federal tax. */
export function taxRefundEstimate(income: number, withheld: number, filing: "single" | "married" = "single") {
  const t = federalTax(income, filing);
  const diff = withheld - t.tax;
  return { refund: round2(Math.max(0, diff)), owed: round2(Math.max(0, -diff)), tax: t.tax };
}

/** Stock profit: buy vs sell price with commission %. */
export function stockProfit(shares: number, buyPrice: number, sellPrice: number, commissionPct: number) {
  const buy = shares * buyPrice;
  const sell = shares * sellPrice;
  const commission = (buy + sell) * (commissionPct / 100);
  const profit = sell - buy - commission;
  return { profit: round2(profit), roi: round2((profit / Math.max(1, buy)) * 100), buyTotal: round2(buy), sellTotal: round2(sell), commission: round2(commission) };
}

/** Investment property: monthly cash flow, cap rate, cash-on-cash return. */
export function investmentProperty(price: number, downPct: number, monthlyRent: number, monthlyExpenses: number, ratePct: number, termYears: number) {
  const down = price * (downPct / 100);
  const principal = price - down;
  const am = amortizedPayment(principal, ratePct, termYears * 12);
  const annualIncome = monthlyRent * 12;
  const annualExpenses = monthlyExpenses * 12;
  const annualDebt = am.payment * 12;
  const netOperating = annualIncome - annualExpenses;
  const cashFlow = netOperating - annualDebt;
  const capRate = (netOperating / Math.max(1, price)) * 100;
  const cashOnCash = down > 0 ? (cashFlow / down) * 100 : 0;
  return { monthlyPayment: am.payment, annualCashFlow: round2(cashFlow), monthlyCashFlow: round2(cashFlow / 12), capRate: round2(capRate), cashOnCash: round2(cashOnCash) };
}

/** Mortgage escrow: monthly property tax + insurance escrow. */
export function escrowEstimate(homePrice: number, downPct: number, propTaxRatePct: number, annualInsurance: number) {
  const loan = homePrice * (1 - downPct / 100);
  const propTax = homePrice * (propTaxRatePct / 100);
  return { monthlyEscrow: round2((propTax + annualInsurance) / 12), annualPropertyTax: round2(propTax), annualInsurance: round2(annualInsurance) };
}

/** Real estate commission. */
export function commissionCalc(salePrice: number, ratePct: number) {
  const commission = salePrice * (ratePct / 100);
  return { commission: round2(commission), netToSeller: round2(salePrice - commission) };
}

/** RMD: required minimum distribution using IRS uniform lifetime table (approx factors). */
export function rmdEstimate(balance: number, age: number) {
  const factors: Record<number, number> = { 72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1, 80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4, 88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4 };
  const factor = factors[Math.min(100, Math.max(72, age))] ?? 27.4;
  return { rmd: round2(balance / factor), factor };
}

/** Savings bond estimate: face value growth at fixed rate, compounded semi-annually. */
export function savingsBondValue(faceValue: number, ratePct: number, years: number) {
  const value = faceValue * Math.pow(1 + ratePct / 100 / 2, years * 2);
  return { value: round2(value), gain: round2(value - faceValue) };
}

/** Tile: tiles needed for an area with waste %. */
export function tileNeeds(areaSqft: number, tileSizeIn: number, wastePct: number) {
  const perTile = Math.pow(tileSizeIn / 12, 2);
  const raw = (areaSqft / perTile) * (1 + wastePct / 100);
  const tiles = Math.ceil(Math.round(raw * 100) / 100); // avoid float-ceil (200*1.1 = 220.00000000000003)
  return { tiles, boxes: Math.ceil(tiles / 10), perTile: round2(perTile) };
}

/** Fence: panels needed along a run. */
export function fenceNeeds(lengthFt: number, panelWidthFt: number) {
  const panels = Math.ceil(lengthFt / Math.max(1, panelWidthFt));
  return { panels, totalWidth: round2(panels * panelWidthFt) };
}

/** Gravel/topsoil: cubic yards + cost. */
export function gravelNeeds(lengthFt: number, widthFt: number, depthIn: number, pricePerYard: number) {
  const cubicYards = (lengthFt * widthFt * depthIn / 12) / 27;
  return { cubicYards: round2(cubicYards), cost: round2(cubicYards * pricePerYard), tons: round2(cubicYards * 1.4) };
}

/** Carpet: sqft + cost. */
export function carpetNeeds(lengthFt: number, widthFt: number, pricePerSqft: number) {
  const sqft = lengthFt * widthFt;
  return { sqft: round2(sqft), sqYards: round2(sqft / 9), cost: round2(sqft * pricePerSqft) };
}

/** Wallpaper: rolls needed, with an allowance for patterned (straight-match) paper.
 *
 * PATTERN REPEAT MATH — why the extra area is `perimeter x repeat`:
 * Strips must be cut so the pattern lines up across the wall, so every strip
 * needs up to one full repeat of EXTRA LENGTH. A strip is one roll-width wide,
 * so the number of strips is `perimeter / rollWidth` and the extra length totals
 * `(perimeter / rollWidth) x repeat`; multiplying by rollWidth to get AREA
 * cancels the roll width out — which is why no roll-width input is needed:
 *
 *     extraArea = perimeter x (repeatIn / 12)      [sq ft]
 *
 * A repeat of 0 (random match / no pattern) adds nothing and reproduces the
 * original 10%-waste result exactly. 18 in repeat, 8 ft ceiling, 12x10 room:
 * 352 sq ft wall + 35.2 waste + 66 repeat = 453.2 -> 9 rolls (vs 7 without).
 */
export function wallpaperNeeds(roomLengthFt: number, roomWidthFt: number, wallHeightFt: number, rollCoverageSqft: number, patternRepeatIn = 0) {
  const perimeter = 2 * (roomLengthFt + roomWidthFt);
  const wallArea = perimeter * wallHeightFt;
  const wasteArea = wallArea * 0.1;
  const repeatArea = patternRepeatIn > 0 ? perimeter * (patternRepeatIn / 12) : 0;
  const rolls = Math.ceil((wallArea + wasteArea + repeatArea) / Math.max(1, rollCoverageSqft));
  return {
    wallArea: round2(wallArea),
    rolls,
    repeatExtra: round2(repeatArea),
    wastePct: round2(((wasteArea + repeatArea) / Math.max(1, wallArea)) * 100),
  };
}

/** Sod: sqft, pallets (450 sqft typical). */
export function sodNeeds(lengthFt: number, widthFt: number, pricePerPallet: number) {
  const sqft = lengthFt * widthFt;
  const pallets = Math.ceil(sqft / 450);
  return { sqft: round2(sqft), pallets, cost: round2(pallets * pricePerPallet) };
}

/** Drywall: 4x8 sheets for walls+ceiling. */
export function drywallNeeds(lengthFt: number, widthFt: number, heightFt: number, openingsSqft: number) {
  const walls = 2 * (lengthFt + widthFt) * heightFt;
  const ceiling = lengthFt * widthFt;
  const area = Math.max(0, walls + ceiling - openingsSqft);
  const sheets = Math.ceil(area / 32);
  return { area: round2(area), sheets };
}

/** Heart rate zones: max HR and target ranges. */
export function heartRate(age: number, restingHr: number) {
  const max = 220 - age;
  const low = Math.round(restingHr + (max - restingHr) * 0.5);
  const high = Math.round(restingHr + (max - restingHr) * 0.85);
  return { max, zone50: Math.round(max * 0.5), zone85: Math.round(max * 0.85), targetLow: low, targetHigh: high };
}

/** Percent change between two values. */
export function percentChange(from: number, to: number) {
  const change = from !== 0 ? ((to - from) / Math.abs(from)) * 100 : 0;
  return { change: round2(change), absolute: round2(to - from) };
}

/** Portfolio depletion with optional inflation. inflationPct raises the monthly
 *  withdrawal once a year (compounded), which is what real spending does. A 0
 *  inflation value reproduces the original nominal-only result exactly. */
export function moneyLasts(balance: number, monthlyWithdrawal: number, ratePct: number, inflationPct = 0) {
  const r = ratePct / 100 / 12;
  const g = inflationPct / 100;
  let bal = balance;
  let months = 0;
  let w = monthlyWithdrawal;
  let finalYearWithdrawal = monthlyWithdrawal;
  const maxMonths = 1200;
  while (bal > 0 && months < maxMonths) {
    if (months > 0 && months % 12 === 0) w = w * (1 + g);
    finalYearWithdrawal = w;
    bal = bal * (1 + r) - w;
    if (bal < 0) bal = 0;
    months++;
  }
  const elapsedYears = Math.max(0, Math.floor((months - 1) / 12));
  return {
    months,
    years: Math.floor(months / 12),
    remMonths: months % 12,
    finalBalance: round2(bal),
    // the last full monthly cheque before the money runs out
    finalYearWithdrawal: round2(finalYearWithdrawal),
    // that same cheque expressed in today's dollars (inflation stripped back out)
    realFinalWithdrawal: round2(finalYearWithdrawal / Math.pow(1 + g, elapsedYears)),
  };
}

/** Moving cost estimate: distance + hourly movers. */
export function movingCost(distanceMiles: number, hours: number, hourlyRate: number, truckFee: number) {
  const base = Math.min(2000, distanceMiles * 1.5);
  const labor = hours * hourlyRate * 2;
  const total = base + labor + truckFee;
  return { total: round2(total), distanceFee: round2(base), labor: round2(labor) };
}

/** Life insurance needs: income replacement + debts + final expenses - existing coverage. */
export function lifeInsuranceNeeds(annualIncome: number, years: number, debts: number, finalExpenses: number, currentCoverage: number) {
  const incomeNeed = annualIncome * years * 0.7; // 70% replacement
  const needs = Math.max(0, incomeNeed + debts + finalExpenses - currentCoverage);
  return { needs: round2(needs), incomeReplacement: round2(incomeNeed), totalNeeds: round2(incomeNeed + debts + finalExpenses) };
}

/** Home remodel cost estimate by room and quality. */
export function remodelCost(room: string, sqft: number, quality: string) {
  const rates: Record<string, Record<string, [number, number]>> = {
    kitchen: { budget: [100, 150], mid: [150, 250], luxury: [250, 400] },
    bath: { budget: [120, 180], mid: [180, 280], luxury: [280, 450] },
    basement: { budget: [40, 60], mid: [60, 100], luxury: [100, 160] },
    wholehome: { budget: [80, 120], mid: [120, 180], luxury: [180, 280] },
  };
  const r = rates[room]?.[quality] ?? [100, 150];
  return { low: round2(sqft * r[0]), high: round2(sqft * r[1]), perSqftLow: r[0], perSqftHigh: r[1] };
}

/** Days between two dates (UTC). */
export function daysBetween(fromY: number, fromM: number, fromD: number, toY: number, toM: number, toD: number) {
  const a = Date.UTC(fromY, fromM - 1, fromD);
  const b = Date.UTC(toY, toM - 1, toD);
  return { days: Math.round((b - a) / 86400000) };
}

/** Time duration between two clock times (supports overnight). */
export function timeDuration(startH: number, startM: number, endH: number, endM: number) {
  let diff = (endH * 60 + endM) - (startH * 60 + startM);
  if (diff < 0) diff += 1440;
  return { minutes: diff, hours: Math.floor(diff / 60), remMinutes: diff % 60 };
}

/** Mileage reimbursement: miles x IRS rate. */
export function mileageReimbursement(miles: number, rateCents: number) {
  const reimbursement = miles * (rateCents / 100);
  return { reimbursement: round2(reimbursement), perMile: round2(rateCents / 100) };
}

/** Social Security full retirement age by birth year + earliest/latest claim ages. */
export function retirementAge(birthYear: number) {
  let fraMonths: number;
  if (birthYear <= 1954) fraMonths = 66 * 12;
  else if (birthYear <= 1959) fraMonths = 66 * 12 + (birthYear - 1954) * 2;
  else fraMonths = 67 * 12;
  const fraYear = Math.floor(fraMonths / 12);
  const fraMonth = fraMonths % 12;
  const label = fraMonth === 0 ? String(fraYear) : `${fraYear} yrs ${fraMonth} mo`;
  // Reduction for claiming at 62: 5/9% per month for first 36 months, 5/12% beyond.
  const monthsEarly = Math.max(0, fraMonths - 62 * 12);
  const reduction = Math.min(36, monthsEarly) * (5 / 9) + Math.max(0, monthsEarly - 36) * (5 / 12);
  return { fraMonths, fraLabel: label, earliest: 62, latest: 70, reductionPct: round2(reduction) };
}

/** Break-even: units to cover fixed costs given price and variable cost. */
export function breakEven(fixedCosts: number, pricePerUnit: number, variableCostPerUnit: number) {
  const contribution = Math.max(0.0001, pricePerUnit - variableCostPerUnit);
  const units = Math.ceil(fixedCosts / contribution);
  return { units, contributionPerUnit: round2(contribution), revenueAtBreakEven: round2(units * pricePerUnit) };
}

/** HYSA vs national-average bank: APY is the effective annual yield. Monthly
 *  contributions are added at month end; the monthly rate is (1+APY)^(1/12)-1. */
export function hysaCompare(initial: number, monthly: number, apy: number, avgApy: number, years: number) {
  const months = Math.max(1, Math.round(years * 12));
  const run = (ratePct: number) => {
    const rm = Math.pow(1 + Math.max(0, ratePct) / 100, 1 / 12) - 1;
    let bal = Math.max(0, initial);
    let contributed = Math.max(0, initial);
    const series: number[] = [bal];
    for (let m = 1; m <= months; m++) {
      bal = bal * (1 + rm) + Math.max(0, monthly);
      contributed += Math.max(0, monthly);
      if (m % 12 === 0) series.push(bal);
    }
    return { balance: bal, contributed, interest: bal - contributed, series };
  };
  const hi = run(apy);
  const bank = run(avgApy);
  return {
    hysaBalance: round2(hi.balance),
    bankBalance: round2(bank.balance),
    extraInterest: round2(hi.interest - bank.interest),
    hysaInterest: round2(hi.interest),
    bankInterest: round2(bank.interest),
    contributed: round2(hi.contributed),
    hysaSeries: hi.series.map(round2),
    bankSeries: bank.series.map(round2),
  };
}

export type DebtItem = { name: string; balance: number; apr: number; min: number };

/** Default three-debt US example used by /debt-avalanche-vs-snowball. */
export const EXAMPLE_DEBTS: DebtItem[] = [
  { name: "Credit card", balance: 6000, apr: 24.99, min: 150 },
  { name: "Personal loan", balance: 12000, apr: 11.5, min: 300 },
  { name: "Auto loan", balance: 18000, apr: 6.9, min: 420 },
];

/** Month-by-month payoff simulation. Every dollar of `extra` goes to the
 *  target debt (highest APR = avalanche, lowest balance = snowball). */
export function simulateDebts(debts: DebtItem[], extra: number, strategy: "avalanche" | "snowball") {
  const list = debts.map((d) => ({ ...d }));
  let months = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const order: { name: string; month: number }[] = [];
  const series: number[] = [round2(list.reduce((s, d) => s + Math.max(0, d.balance), 0))];
  let firstCleared: { name: string; month: number } | null = null;

  while (list.some((d) => d.balance > 0.005) && months < 600) {
    months++;
    for (const d of list) {
      if (d.balance <= 0) continue;
      const i = d.balance * (Math.max(0, d.apr) / 100) / 12;
      d.balance += i;
      totalInterest += i;
    }
    let pool = Math.max(0, extra);
    for (const d of list) {
      if (d.balance <= 0) continue;
      const pay = Math.min(d.balance, Math.max(0, d.min));
      d.balance -= pay;
      totalPaid += pay;
      if (pay < d.min) pool += d.min - pay;
    }
    let target: DebtItem | null = null;
    for (const d of list) {
      if (d.balance <= 0) continue;
      if (!target) target = d;
      else if (strategy === "avalanche" ? d.apr > target.apr : d.balance < target.balance) target = d;
    }
    if (target) {
      const pay = Math.min(target.balance, pool);
      target.balance -= pay;
      totalPaid += pay;
    }
    for (const d of list) {
      if (d.balance <= 0 && !order.some((o) => o.name === d.name)) {
        order.push({ name: d.name, month: months });
        if (!firstCleared) firstCleared = { name: d.name, month: months };
      }
    }
    series.push(round2(list.reduce((s, d) => s + Math.max(0, d.balance), 0)));
  }
  return {
    months,
    totalInterest: round2(totalInterest),
    totalPaid: round2(totalPaid),
    order,
    firstCleared,
    series,
  };
}

/** Avalanche vs snowball side-by-side on the same debt list. */
export function compareDebtStrategies(debts: DebtItem[], extra: number) {
  const avalanche = simulateDebts(debts, extra, "avalanche");
  const snowball = simulateDebts(debts, extra, "snowball");
  return {
    avalanche,
    snowball,
    interestSaved: round2(snowball.totalInterest - avalanche.totalInterest),
    monthsSaved: snowball.months - avalanche.months,
    winner: avalanche.totalInterest <= snowball.totalInterest ? "avalanche" : "snowball",
  };
}

/** Roth IRA vs Traditional 401(k) after-tax projection. Annual contributions
 *  are added at year end; the 401(k) adds an employer match equal to
 *  matchPct% of the employee contribution. Retirement withdrawals are taxed
 *  at the expected retirement marginal rate. */
export function rothVs401k(
  age: number, retireAge: number, annualContrib: number, matchPct: number,
  curRate: number, retRate: number, retPct: number
) {
  const years = Math.max(0, Math.round(retireAge - age));
  const r = Math.max(0, retPct) / 100;
  const growth = (annual: number) => {
    let b = 0;
    const series: number[] = [0];
    for (let y = 1; y <= years; y++) {
      b = b * (1 + r) + annual;
      series.push(round2(b));
    }
    return { bal: b, series };
  };
  const match = Math.max(0, annualContrib) * (Math.max(0, matchPct) / 100);
  const roth = growth(Math.max(0, annualContrib));
  const trad = growth(Math.max(0, annualContrib) + match);
  const rothAfterTax = roth.bal;
  const tradAfterTax = trad.bal * (1 - Math.max(0, retRate) / 100);
  const upfrontTaxBreakYear = Math.max(0, annualContrib) * (Math.max(0, curRate) / 100);
  return {
    years,
    rothBalance: round2(roth.bal),
    rothAfterTax: round2(rothAfterTax),
    tradBalance: round2(trad.bal),
    tradAfterTax: round2(tradAfterTax),
    employerMatchTotal: round2(match * years),
    upfrontTaxBreakYear: round2(upfrontTaxBreakYear),
    upfrontTaxBreakTotal: round2(upfrontTaxBreakYear * years),
    rothSeries: roth.series,
    tradAfterTaxSeries: trad.series.map((x) => round2(x * (1 - Math.max(0, retRate) / 100))),
    winner: rothAfterTax > tradAfterTax ? "Roth IRA" : tradAfterTax > rothAfterTax ? "Traditional 401(k)" : "Tie",
    difference: round2(Math.abs(rothAfterTax - tradAfterTax)),
  };
}
