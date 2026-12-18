import GuideDoc from "../../../components/GuideDoc";
import { federalTax, fica, stateTax } from "../../../lib/calc";

const SALARY = 100000;
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const usd2 = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fed = federalTax(SALARY, "single");
const ficaAmt = fica(SALARY, "single");
const base = SALARY - fed.tax - ficaAmt.total;

const NAMES = {
  TX: "Texas", FL: "Florida", WA: "Washington", NV: "Nevada", TN: "Tennessee",
  WY: "Wyoming", SD: "South Dakota", AK: "Alaska", NH: "New Hampshire",
  CA: "California", NY: "New York", NJ: "New Jersey",
};
const NO_TAX = ["TX", "FL", "WA", "NV", "TN", "WY", "SD", "AK", "NH"];
const HIGH_TAX = ["CA", "NY", "NJ"];

const rows = [...NO_TAX, ...HIGH_TAX].map((abbr) => {
  const st = stateTax(SALARY, abbr, "single").tax;
  return { abbr, name: NAMES[abbr], stateTax: st, net: base - st };
});
const byAbbr = Object.fromEntries(rows.map((r) => [r.abbr, r]));

const doc = {
  slug: "state-income-tax-comparison-2026",
  title: "State Income Tax Comparison 2026: $100,000 Take-Home in 12 States",
  h1: "State income tax comparison 2026: what $100,000 actually leaves you",
  description:
    "The nine states with no wage income tax compared with California, New York and New Jersey on a $100,000 single-filer salary — federal tax, FICA and state tax computed by the same engine as the calculators.",
  eyebrow: "Pay & tax · 50-state comparison",
  lede:
    "The same $100,000 salary leaves between " + usd(byAbbr.CA.net) + " and " + usd(byAbbr.TX.net) + " depending on which state you file in. That spread is the whole argument for looking at take-home rather than gross, and it is smaller — and more specific — than most state-ranking articles suggest.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-taxes-paycheck-neutral.svg",
    alt: "Paycheck graphic showing gross pay split into take-home pay, withholding and FICA, with the order of deductions",
    width: 480,
    height: 240,
  },
  takeaways: [
    `Federal tax (${usd(fed.tax)}) and FICA (${usd(ficaAmt.total)}) are identical in every state — the state line is the only variable at a $100,000 salary.`,
    `Texas, Florida, Washington, Nevada, Tennessee, Wyoming, South Dakota, Alaska and New Hampshire take $0 in state income tax on wages.`,
    `California takes ${usd(byAbbr.CA.stateTax)} on $100,000, New York ${usd(byAbbr.NY.stateTax)} and New Jersey ${usd(byAbbr.NJ.stateTax)} — a spread of ${usd(byAbbr.NJ.stateTax - byAbbr.CA.stateTax)} between the three high-tax states themselves.`,
    `Take-home at $100,000 runs from ${usd(byAbbr.TX.net)} in Texas to ${usd(byAbbr.CA.net)} in California, a difference of ${usd(byAbbr.TX.net - byAbbr.CA.net)} a year.`,
    "A no-income-tax state is not a no-tax state: property tax and sales tax are where those states raise revenue, and both hit a household budget that a paycheck calculator does not show.",
  ],
  chart: {
    kind: "bar",
    title: "Take-home pay on a $100,000 salary, single filer (2026)",
    alt: "Bar chart comparing net take-home pay at 100,000 dollars in California, New York, New Jersey and Texas",
    bars: [
      { label: "California", value: byAbbr.CA.net, color: "#94A3B8" },
      { label: "New York", value: byAbbr.NY.net, color: "#64748B" },
      { label: "New Jersey", value: byAbbr.NJ.net, color: "#475569" },
      { label: "Texas", value: byAbbr.TX.net, color: "#10B981" },
    ],
    caption:
      "Single filer, standard deduction, no pre-tax elections. State tax is interpolated across each state's own marginal schedule — exact for flat-rate states, interpolated for progressive ones — and excludes state deductions, credits and local taxes.",
  },
  sections: [
    {
      h2: "What a no-income-tax state actually means",
      paras: [
        "Nine states levy no tax on wage income: Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming. New Hampshire is the odd one out — it has no tax on wages, but it has historically taxed interest and dividends separately, a tax that is not part of this model and not part of a paycheck.",
        "For a salaried employee the effect is simple: there is no fourth line between FICA and take-home. Federal withholding and FICA are the same in every state because both are federal, so moving from California to Texas changes exactly one number — and that number should be compared against what the state charges you elsewhere.",
      ],
    },
    {
      h2: "Worked comparison: $100,000, single filer, twelve states",
      table: {
        head: ["State", "Federal", "FICA", "State income tax", "Net take-home"],
        rows: rows.map((r) => [r.name, usd(fed.tax), usd(ficaAmt.total), usd(r.stateTax), usd(r.net)]),
        note:
          "Same salary, same filing status, same engine. The nine states listed first have no tax on wage income. Effective state rates are interpolated from each state's own marginal range, so a progressive state's figure is an estimate rather than a withholding instruction.",
      },
      paras: [
        "The federal line does not move: " + usd(fed.tax) + " on $100,000, an effective " + ((fed.tax / SALARY) * 100).toFixed(1) + "% after the " + usd(fed.stdDeduction) + " standard deduction. FICA is " + usd(ficaAmt.total) + ", which is 6.2% Social Security on the full salary plus 1.45% Medicare. Both are federal and both follow you across a state line.",
        "In California the state line is " + usd(byAbbr.CA.stateTax) + ". In New York it is " + usd(byAbbr.NY.stateTax) + " and in New Jersey " + usd(byAbbr.NJ.stateTax) + ". Those three are not interchangeable: their marginal schedules differ all the way up, which is why the ranking inside the high-tax group is not the same at $60,000 as at $100,000.",
      ],
    },
    {
      h2: "Why the gap is smaller than the headline rate",
      paras: [
        "A state's top marginal rate is the rate on its last dollar, not on your salary. California's schedule runs from its lowest band to its highest, and at $100,000 a single filer sits inside that range rather than at its top. The effective rate the engine produces for California is " + ((byAbbr.CA.stateTax / SALARY) * 100).toFixed(1) + "% — well below the marginal rate a ranking table would quote.",
        "It is also not the same base as the federal one. States borrow the federal definition of income but not the federal standard deduction, so a state's taxable income can be higher than the federal taxable income for the same salary. That is why a state's effective rate applied to gross pay understates the rate applied to the income it actually taxes.",
      ],
    },
    {
      h2: "Property tax and sales tax fill the gap",
      paras: [
        "Texas and Florida raise revenue through property and sales tax. A homeowner in a high-property-tax state can pay more in property tax than a California homeowner pays in income tax at a middle income — and the paycheck calculator cannot show it, because property tax is not withheld from a paycheck.",
        "The honest comparison therefore has three lines, not one: income tax withheld, property tax paid, and combined sales tax on the taxable spending you actually do. The state pages on this site carry each state's average effective property tax rate and combined sales rate beside its income-tax structure so the three can be compared together.",
      ],
    },
    {
      h2: "How to compare two offers in different states",
      bullets: [
        "Run both through the same calculator with the same salary, filing status and pre-tax elections — one at a time, so nothing else changes.",
        "Add the housing cost difference: a lower income tax in a city with a much higher rent or price-to-income ratio is not a raise.",
        "Check reciprocity: several state pairs have agreements that mean you pay tax only where you live, not where you work.",
        "Remember that remote work is taxed where you live in most states today, and where your employer has a physical presence in some.",
        "If moving mid-year, expect part-year returns in both states — the total lands close to a weighted average of the two.",
      ],
    },
    {
      h2: "What this comparison does not model",
      paras: [
        "Each state here is interpolated across its own marginal range: exact for flat-rate states, an average for progressive ones. It does not apply state bracket thresholds, state deductions, credits, local or city income taxes, or reciprocity agreements.",
        "That is enough to rank states and enough to size a move. It is not a withholding instruction: for what your employer should withhold, the source is your state's revenue authority and the form you file with payroll, and for an estimate of what you will owe, the state's own tax rate schedules are the reference.",
      ],
    },
    {
      h2: "What moves the ranking the most",
      paras: [
        "At $100,000 the state-income-tax ranking is California, then New York, then New Jersey — but that order is not stable across incomes. States differ in where their brackets start, how steep the top rates get and whether they impose a flat rate at all, so the gap between them widens or narrows as income rises. A comparison run at one salary tells you about that salary and not about the state's general reputation.",
        "The other variable is what the state taxes apart from wages. Some states apply local or city income tax on top of the state schedule, which is not modelled here and can be significant in a major city. Others exempt retirement income, Social Security or part of investment income. Two states with the same headline wage-tax ranking can differ sharply for a retiree, an investor, or someone whose income is a mix of salary and capital gains.",
        "For a decision, run your own salary and filing status in the take-home calculator for each state, then add the property tax and sales tax averages that the state pages publish. The state income tax line is the part the payroll calculator can show; the rest of the state's tax bill arrives in other envelopes.",
      ],
    },
  ],
  faq: [
    {
      q: "Which states have no income tax in 2026?",
      a: "Nine states levy no tax on wage income: Alaska, Florida, Nevada, New Hampshire, South Dakota, Tennessee, Texas, Washington and Wyoming. New Hampshire taxes some investment income separately rather than wages, and that tax is not part of the paycheck calculation here.",
    },
    {
      q: "How much more take-home pay does Texas have than California on $100,000?",
      a: `At $100,000 for a single filer, Texas take-home is ${usd(byAbbr.TX.net)} and California take-home is ${usd(byAbbr.CA.net)} — ${usd(byAbbr.TX.net - byAbbr.CA.net)} a year more, which is the California state income tax of ${usd(byAbbr.CA.stateTax)}. Federal tax and FICA are identical in both states.`,
    },
    {
      q: "Is a no-income-tax state always cheaper?",
      a: "No. States with no income tax typically raise more revenue through property tax and sales tax. The comparison that matters is total tax plus housing cost at your income, not the income-tax line alone. The state pages list each state's average effective property tax rate and combined sales tax alongside its income tax structure.",
    },
  ],
  sources: [
    {
      label: "IRS — State and local governments tax information",
      href: "https://www.irs.gov/businesses/small-businesses-self-employed/state-and-local-governments",
      note: "federal framework under which state income taxes are administered",
      gov: true,
    },
    {
      label: "California Franchise Tax Board — tax rates and brackets",
      href: "https://www.ftb.ca.gov/forms/2025/2025-540-tax-rate-schedules.html",
      note: "California's progressive schedule, which the state figure is interpolated across",
      gov: true,
    },
    {
      label: "New York State Department of Taxation and Finance — tax rate schedules",
      href: "https://www.tax.ny.gov/pit/file/tax_tables.htm",
      note: "New York's rate tables and brackets",
      gov: true,
    },
    {
      label: "State of New Jersey — Division of Taxation, income tax rates",
      href: "https://www.nj.gov/treasury/taxation/",
      note: "New Jersey's marginal schedule",
      gov: true,
    },
    {
      label: "Texas Comptroller of Public Accounts",
      href: "https://comptroller.texas.gov/taxes/",
      note: "Texas raises revenue through sales and franchise taxes, not an individual income tax",
      gov: true,
    },
  ],
  related: [
    {
      href: "/take-home-pay-calculator",
      label: "Take-Home Pay Calculator",
      why: "Compare any salary across all 50 states, including the nine with no wage income tax.",
    },
    {
      href: "/tax-bracket-calculator",
      label: "Tax Bracket Calculator",
      why: "See which federal bracket your last dollar lands in at your income and filing status.",
    },
  ],
};

export default function StateIncomeTaxGuide() {
  return <GuideDoc doc={doc} />;
}
