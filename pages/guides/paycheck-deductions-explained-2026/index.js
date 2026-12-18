import GuideDoc from "../../../components/GuideDoc";
import { federalTax, fica, stateTax, marginalRate, STD_DEDUCTION, SS_WAGE_BASE, TAX_YEAR } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const pct = (n) => (n * 100).toFixed(2) + "%";

/** Every figure below is computed by the same engine the calculators run. */
function build(salary) {
  const fed = federalTax(salary, "single");
  const f = fica(salary, "single");
  const net = salary - fed.tax - f.total;
  const k6 = Math.round(salary * 0.06);
  const fedWith401k = federalTax(salary - k6, "single");
  return {
    salary,
    taxable: fed.taxable,
    marginal: Math.round(marginalRate(fed.taxable, "single") * 100),
    fed: fed.tax,
    fica: f.total,
    ss: f.socialSecurity,
    medicare: f.medicare,
    net,
    effective: fed.tax / salary,
    k6,
    taxSaved: fed.tax - fedWith401k.tax,
  };
}

const a = build(65000);
const b = build(120000);
const tx = stateTax(65000, "TX", "single");

const doc = {
  slug: "paycheck-deductions-explained-2026",
  title: "Paycheck Deductions Explained: Where $65,000 and $120,000 Go in 2026",
  h1: "Paycheck deductions explained: where $65,000 and $120,000 actually go in 2026",
  description:
    "Federal withholding, 2026 FICA (Social Security to the $184,500 wage base plus Medicare) and pre-tax 401(k) math worked for $65,000 and $120,000 salaries, with every figure computed by the calculator engine.",
  eyebrow: `Pay & tax · ${TAX_YEAR} FICA and withholding`,
  lede:
    "A salary is a promise; a paycheck is an arithmetic result. Three separate systems touch your pay — federal withholding, FICA, and your state — and two of them do not care about the same inputs. Here is the order they are applied in, and exactly what each one takes at $65,000 and $120,000.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-taxes-paycheck-neutral.svg",
    alt: "Paycheck graphic showing gross pay split into take-home pay, withholding and FICA, with the order of deductions",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On a $65,000 salary, single filer, federal income tax is ${usd(a.fed)} and FICA is ${usd(a.fica)}, leaving ${usd(a.net)} before any state tax.`,
    `At $120,000 the same three lines are ${usd(b.fed)} federal and ${usd(b.fica)} FICA, leaving ${usd(b.net)} — the effective federal rate rises from ${pct(a.effective)} to ${pct(b.effective)}.`,
    `Social Security is 6.2% only up to the ${usd(SS_WAGE_BASE)} 2026 wage base; Medicare is 1.45% with no ceiling, plus a 0.9% surtax above $200,000 single.`,
    `A 6% pre-tax 401(k) election cuts federal tax by ${usd(a.taxSaved)} at $65,000 and ${usd(b.taxSaved)} at $120,000 — because it lowers taxable income, not gross pay.`,
    "Pre-tax retirement contributions reduce income tax but not Social Security or Medicare, which is why FICA looks unchanged after you start contributing.",
  ],
  chart: {
    kind: "bar",
    title: "Where a $65,000 single-filer paycheck goes (2026)",
    alt: "Bar chart of a $65,000 salary split into take-home pay, federal income tax and FICA",
    bars: [
      { label: "Take-home", value: a.net, color: "#10B981" },
      { label: "Federal income tax", value: a.fed, color: "#475569" },
      { label: "FICA (SS + Medicare)", value: a.fica, color: "#94A3B8" },
    ],
    caption:
      "Single filer, standard deduction, no state income tax (Texas), no pre-tax elections. Computed by the same engine as the paycheck calculator.",
  },
  sections: [
    {
      h2: "The order of the paycheck",
      paras: [
        "Deductions are not applied in the order they appear on the stub. However your payroll vendor prints it, the algebra runs gross pay first, then pre-tax elections, then the income-tax base, and FICA is computed on a separate track that ignores most of the pre-tax lines.",
        "The standard deduction of " + usd(STD_DEDUCTION.single) + " for a single filer is not a deduction on your paycheck at all — it is applied on the return. What your employer withholds is an estimate built from that assumption, which is why the withholding you see and the tax you eventually owe can differ in either direction.",
      ],
    },
    {
      h2: "Federal withholding is a bracket calculation, not a flat rate",
      paras: [
        `At $65,000 the federal income tax is ${usd(a.fed)}, an effective rate of ${pct(a.effective)} of gross pay. At $120,000 it is ${usd(b.fed)}, or ${pct(b.effective)}. Neither number is your marginal rate — that is the rate on your last dollar: ${a.marginal}% at $65,000 (taxable income ${usd(a.taxable)} after the deduction) and ${b.marginal}% at $120,000 (taxable income ${usd(b.taxable)}).`,
        "The difference between the two rates is the entire reason a raise never reduces take-home pay. A higher bracket only applies to the slice of income above its threshold; the dollars below it keep the lower rates they were already taxed at. Any calculation that shows take-home falling when gross pay rises is applying a flat rate by mistake.",
      ],
    },
    {
      h2: "FICA in 2026: two taxes with different ceilings",
      paras: [
        `Social Security is 6.2% of wages up to the ${usd(SS_WAGE_BASE)} 2026 wage base — ${usd(65000 * 0.062)} on $65,000 and ${usd(120000 * 0.062)} on $120,000. Medicare is 1.45% of wages with no ceiling, so it keeps applying at every salary level.`,
        `The two together are ${usd(a.fica)} at $65,000 and ${usd(b.fica)} at $120,000. Above $200,000 single or $250,000 married filing jointly, an additional 0.9% Medicare surtax applies to wages over the threshold; it is withheld by the employer once year-to-date wages cross it, which is why the last few checks of the year can look smaller.`,
      ],
    },
    {
      h2: "Worked example: the same salary in two different pictures",
      table: {
        head: ["Line", "$65,000", "$120,000"],
        rows: [
          ["Gross wages", usd(a.salary), usd(b.salary)],
          ["Federal income tax", usd(a.fed), usd(b.fed)],
          ["Social Security (6.2%)", usd(a.ss), usd(b.ss)],
          ["Medicare (1.45%)", usd(a.medicare), usd(b.medicare)],
          ["State income tax (Texas)", "$0", "$0"],
          ["Net before pre-tax elections", usd(a.net), usd(b.net)],
          ["Effective federal rate", pct(a.effective), pct(b.effective)],
        ],
        note:
          "Single filer, standard deduction, no dependents or credits. Texas is used because it has no individual income tax, so the federal and FICA columns are the whole story.",
      },
      paras: [
        "The table is deliberately boring in one respect: state tax is zero because Texas is one of the nine states with no individual income tax. Swap in California or New York and a fourth line appears between FICA and net — see the state income tax comparison for the size of that line.",
      ],
    },
    {
      h2: "What a pre-tax 401(k) actually changes",
      paras: [
        `Electing 6% into a traditional 401(k) moves ${usd(a.k6)} at $65,000 and ${usd(b.k6)} at $120,000 out of taxable income. Federal tax falls by ${usd(a.taxSaved)} and ${usd(b.taxSaved)} respectively — that is the deduction, not the contribution. You do not get the contribution back; you defer the tax on it.`,
        "What the 401(k) election does not change is FICA. Traditional 401(k) contributions are still subject to Social Security and Medicare, so the FICA line stays exactly where it was. A health savings account funded through payroll is different: those contributions are excluded from FICA as well as income tax, provided they go through the employer's plan rather than a direct deposit into an HSA.",
      ],
      table: {
        head: ["With a 6% traditional 401(k)", "$65,000", "$120,000"],
        rows: [
          ["Contribution deferred", usd(a.k6), usd(b.k6)],
          ["Federal income tax", usd(a.fed - a.taxSaved), usd(b.fed - b.taxSaved)],
          ["Federal tax saved this year", usd(a.taxSaved), usd(b.taxSaved)],
          ["FICA — unchanged", usd(a.fica), usd(b.fica)],
        ],
      },
    },
    {
      h2: "State tax is a third, independent layer",
      paras: [
        `Texas adds nothing: state income tax on a $65,000 salary is ${usd(tx.tax)}. A state like California or New York adds its own schedule on top of the federal numbers above, and because the federal standard deduction does not carry over, the state base and the federal base are not the same number.`,
        "That is why two offer letters with identical salaries in different states are not comparable as written. The state layer is also why state tax in this engine is an estimate rather than a withholding instruction — it interpolates a progressive schedule rather than modelling bracket thresholds, deductions and credits, and a state's own revenue authority is the source that decides.",
      ],
    },
    {
      h2: "Five deductions people miscount",
      bullets: [
        "Gross pay is not the salary divided by twelve for every cycle — biweekly payroll produces 26 checks a year, so a check is salary divided by 26, not by 24.",
        "Pre-tax health premiums reduce income tax; they do not reduce FICA for Social Security withholding purposes (most Section 125 plans except HSA-style accounts).",
        "Bonus withholding uses a flat supplemental rate, which is rarely the same as your marginal rate — that is why a bonus can beget a balance due in April or a bigger refund than expected.",
        "An additional withholding request on Form W-4 is per check, not per year, and it is not refundable to you until you file.",
        "Roth 401(k) contributions come out after tax and show up in take-home; the FICA line is still unchanged.",
      ],
    },
    {
      h2: "The 401(k) limit and the match you should not skip",
      paras: [
        "The 2026 elective deferral limit is $24,500 for a 401(k), with an additional catch-up available at 50 and over. That ceiling is far above what 6% of $65,000 ($3,900) or $120,000 ($7,200) represents, which means the limit rarely constrains an employee who is contributing at a modest percentage — the constraint is the budget, not the regulation.",
        "The employer match is the exception worth understanding in dollars. A typical formula matches a percentage of what you contribute, capped at a percentage of salary. Below the cap, every contribution gets a match; above it, nothing extra. That makes the cap the highest-return contribution you have, and it is why the advice is always the same: contribute at least enough to capture the full match before increasing anything else. A 100% match on the first 6% is an instant doubling of the money you put in — an outcome no investment in an open market can promise.",
      ],
    },
  ],
  faq: [
    {
      q: "Why is my take-home different from this estimate?",
      a: `The engine models federal withholding, FICA and state tax at a given salary and filing status. Employers also withhold for pre-tax health insurance, 401(k) and HSA elections, and the W-4 let you claim credits or request extra withholding. Any of those moves the number, so compare the line items rather than the total. At $65,000 single in Texas the model gives ${usd(a.net)}; health premiums of $200 a month would reduce that further and reduce federal tax with it.`,
    },
    {
      q: "Does a 401(k) contribution lower FICA?",
      a: "No. Traditional 401(k) contributions lower federal and state taxable income but stay subject to Social Security and Medicare. A payroll HSA contribution is the common exception — it is excluded from both. That is why the FICA line on a stub often does not move after someone starts contributing to retirement.",
    },
    {
      q: "How many paychecks is a $65,000 salary?",
      a: "It depends on the pay frequency the employer uses: 52 weekly, 26 biweekly, 24 semimonthly or 12 monthly. The annual total is the same; only the check size changes. At $65,000 the biweekly gross is $2,500 and the monthly gross is $5,416.67. The payroll calculator shows net pay for whichever frequency you select.",
    },
  ],
  sources: [
    {
      label: "IRS Publication 15 (Circular E), Employer's Tax Guide 2026",
      href: "https://www.irs.gov/publications/p15",
      note: `federal withholding tables, FICA rates and the ${usd(SS_WAGE_BASE)} Social Security wage base`,
      gov: true,
    },
    {
      label: "IRS Rev. Proc. 2025-32 — 2026 inflation adjustments",
      href: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",
      note: `§4.01 tax rate tables and §4.14 standard deduction (${usd(STD_DEDUCTION.single)} single, ${usd(STD_DEDUCTION.married)} married filing jointly)`,
      gov: true,
    },
    {
      label: "SSA — Contribution and benefit base",
      href: "https://www.ssa.gov/oact/cola/cbb.html",
      note: "the annual wage base that Social Security tax applies up to",
      gov: true,
    },
    {
      label: "IRS Topic No. 751 — Social Security and Medicare withholding rates",
      href: "https://www.irs.gov/taxtopics/tc751",
      note: "6.2% Social Security, 1.45% Medicare, 0.9% additional Medicare tax above the threshold",
      gov: true,
    },
  ],
  related: [
    {
      href: "/paycheck-calculator",
      label: "Paycheck Calculator",
      why: "Enter a salary, state and pay frequency to see net pay per check with every withholding line broken out.",
    },
    {
      href: "/salary-after-tax-calculator",
      label: "Salary After Tax Calculator",
      why: "Annual view of the same calculation, across all 50 states.",
    },
  ],
};

export default function PaycheckDeductionsGuide() {
  return <GuideDoc doc={doc} />;
}
