import GuideDoc from "../../../components/GuideDoc";
import { capitalGains, LTCG_ZERO_MAX, LTCG_FIFTEEN_MAX } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

const GAIN = 50000;
const INCOME = 60000;
const lt = capitalGains(GAIN, INCOME, "long");
const st = capitalGains(GAIN, INCOME, "short");

const INCOMES = [30000, 60000, 200000, 600000];
const rows = INCOMES.map((inc) => ({
  income: inc,
  ...capitalGains(GAIN, inc, "long"),
}));

const doc = {
  slug: "capital-gains-tax-rates-2026",
  title: "Capital Gains Tax Rates 2026: 0%, 15%, 20% and the 3.8% NIIT",
  h1: "Capital gains tax rates in 2026: 0%, 15%, 20% and the 3.8% surtax",
  description:
    "2026 long-term capital gains brackets ($49,450 and $545,500), short-term vs long-term treatment, the 3.8% net investment income tax and how wash-sale and tax-loss harvesting rules work.",
  eyebrow: "Pay & tax · capital gains",
  lede:
    "How long you held the asset decides which tax table applies. Held a year or less, the gain is ordinary income taxed at your marginal rate. Held longer, it stacks on top of your other income and is taxed at 0%, 15% or 20% — with a 3.8% surtax above a threshold that is separate from the brackets.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-taxes-paycheck-neutral.svg",
    alt: "Paycheck graphic showing gross pay split into take-home pay, withholding and FICA, with the order of deductions",
    width: 480,
    height: 240,
  },
  takeaways: [
    `A $50,000 long-term gain on top of $60,000 of taxable income is taxed at ${usd(lt.tax)} — an effective ${lt.effectiveRate}% — against ${usd(st.tax)} if the same gain were short-term.`,
    `The 2026 long-term 0% band runs to ${usd(LTCG_ZERO_MAX)} of taxable income for a single filer, 15% to ${usd(LTCG_FIFTEEN_MAX)}, and 20% above it.`,
    "Long-term gains stack on top of ordinary income, so the bracket a gain lands in depends on your other income, not on the size of the gain alone.",
    "The 3.8% net investment income tax applies above $200,000 of MAGI for a single filer and $250,000 for married filing jointly, on top of the capital gains rate.",
    "A wash sale disallows a loss if you repurchase a substantially identical security within 30 days before and after the sale — including in an IRA.",
  ],
  chart: {
    kind: "bar",
    title: "Effective tax rate on a $50,000 long-term gain by taxable income (2026)",
    alt: "Bar chart of the effective federal tax rate on a 50,000 dollar long-term capital gain at four levels of taxable income",
    unit: "%",
    bars: rows.map((r, i) => ({
      label: usd(r.income) + " income",
      value: r.effectiveRate,
      color: i === 0 ? "#10B981" : i === 3 ? "#475569" : "#64748B",
    })),
    caption:
      "Effective federal rate on the gain itself, before state tax and before the 3.8% net investment income tax. The 0% band is not a special rate — it is the long-term table applying at a low enough income.",
  },
  sections: [
    {
      h2: "Holding period decides which table applies",
      paras: [
        "One year of holding is the dividing line. Sell at 12 months plus a day and the gain is long-term, taxed at the preferential schedule. Sell at 11 months and it is short-term, taxed as ordinary income at your marginal rate — which for a middle-income earner is the difference between 15% and 22% or more.",
        "The holding period starts the day after you acquire the asset and includes the day you sell. Shares bought on a dividend reinvestment date each carry their own period, which is why a lot-by-lot statement matters when you sell part of a position.",
      ],
    },
    {
      h2: "The 2026 long-term brackets",
      table: {
        head: ["Long-term rate", "Single filer taxable income", "How the gain is taxed"],
        rows: [
          ["0%", "Up to " + usd(LTCG_ZERO_MAX), "Gain inside the band is untaxed federally"],
          ["15%", usd(LTCG_ZERO_MAX) + " to " + usd(LTCG_FIFTEEN_MAX), "Gain above the 0% top, up to the 20% threshold"],
          ["20%", "Above " + usd(LTCG_FIFTEEN_MAX), "Gain in the top band"],
        ],
        note:
          "Thresholds are for a single filer and are indexed for inflation — these are the 2026 figures from IRS Rev. Proc. 2025-32. Married filing jointly has its own thresholds. Gains stack on top of ordinary taxable income.",
      },
      paras: [
        `The 0% band is the part most people miss. A single filer with ${usd(30000)} of taxable income and a $50,000 long-term gain has ${usd(30000 + 50000)} of total taxable income, so ${usd(LTCG_ZERO_MAX - 30000)} of the gain sits in the 0% band and the rest is taxed at 15%. The gain itself was large; the rate applied to it was low because the income underneath was low.`,
      ],
    },
    {
      h2: "Worked: a $50,000 gain, short-term versus long-term",
      table: {
        head: ["Treatment", "Tax on the gain", "Effective rate on the gain", "Net after federal tax"],
        rows: [
          ["Short-term (ordinary income)", usd(st.tax), st.effectiveRate + "%", usd(st.net)],
          ["Long-term (preferential)", usd(lt.tax), lt.effectiveRate + "%", usd(lt.net)],
        ],
        note:
          "On top of $60,000 of taxable income, single filer, before state tax and before the 3.8% net investment income tax. The short-term figure comes from the change in ordinary federal tax caused by adding the gain.",
      },
      paras: [
        `The same $50,000 costs ${usd(st.tax - lt.tax)} more in federal tax when it is short-term. That is the price of the holding period, and it is why the difference between a December sale and a January sale can be thousands of dollars.`,
        "The short-term rate is not a fixed number either: it is the marginal rate on the last dollar, so the same gain costs more at a higher income because it pushes income into higher ordinary brackets.",
      ],
    },
    {
      h2: "The 3.8% net investment income tax",
      paras: [
        "Above a threshold of modified adjusted gross income, an additional 3.8% applies to the lesser of net investment income or the excess over the threshold. For a single filer the threshold is $200,000; married filing jointly, $250,000. It sits on top of the capital gains bracket rather than replacing it.",
        "That means a high-income seller can pay 15% plus 3.8% on the same gain, or 20% plus 3.8% in the top band. State tax is separate and stacks on both. The 3.8% is calculated on Form 8960 and is not withheld at the brokerage — it is settled with the annual return, which is why a large gain can produce an unexpected balance due.",
      ],
    },
    {
      h2: "Wash sales and tax-loss harvesting",
      paras: [
        "A loss is only deductible against other gains and up to $3,000 of ordinary income a year, with the remainder carried forward. A wash sale rule disallows the loss if you buy a substantially identical security within 30 days before or after the sale, including purchases in an IRA or through an automatic dividend reinvestment.",
        "Tax-loss harvesting is the deliberate version: sell a position at a loss to realize the deduction, and replace it with something similar but not substantially identical to keep the market exposure. The 30-day window applies in both directions and applies across all of your accounts, so a repurchase in a spouse's account or an IRA can disallow the loss. If you want the position back, wait out the window rather than cross it.",
      ],
    },
    {
      h2: "What to check before the year ends",
      bullets: [
        "Confirm the holding period on each lot — one day can change the rate on the whole gain.",
        "Check whether the gain pushes your total income over a 3.8% threshold.",
        "Review unrealised losses for harvesting, and confirm no purchase inside 30 days before or after.",
        "Remember that mutual fund capital gains distributions are taxable even if you did not sell.",
        "Check your state's treatment: most states tax capital gains as ordinary income.",
      ],
    },
    {
      h2: "State tax, timing and the end of the year",
      paras: [
        "The federal schedule is only half the bill. Most states tax capital gains as ordinary income at their own rates, which for a high-income seller in a high-tax state can add several points on top of the federal figure, and a few states treat long-term gains more favourably. The 3.8% net investment income tax is federal only and is not offset by state tax paid.",
        "Timing is the lever individuals control. A sale in December realizes the gain in this tax year; the same sale in early January realizes it next year, which can matter if next year's income is lower or if the sale crosses a bracket boundary. The reverse also applies: a loss harvested in a down year can offset gains in the same year and up to $3,000 of ordinary income, with the remainder carried forward.",
        "Two traps survive the arithmetic. A fund distribution in December is taxable even though you did not sell anything, so check the estimated distribution before buying into a fund late in the year. And a gift of appreciated stock to a charity is generally deductible at fair market value while avoiding the capital gain entirely — a different tax treatment from selling and donating the cash.",
      ],
    },
  ],
  faq: [
    {
      q: "What is the long-term capital gains rate for 2026?",
      a: `0%, 15% or 20% depending on taxable income. For a single filer the 0% band runs to ${usd(LTCG_ZERO_MAX)} of taxable income, 15% to ${usd(LTCG_FIFTEEN_MAX)} and 20% above that. The brackets are indexed for inflation and published each autumn for the following year.`,
    },
    {
      q: "How is a capital gain taxed if I sell within a year?",
      a: "As ordinary income. The gain is added to your taxable income and taxed at your marginal rate for the year, which is usually higher than the long-term rate. On a $50,000 gain on top of $60,000 of taxable income the difference is several thousand dollars of federal tax.",
    },
    {
      q: "What is the wash sale rule?",
      a: "If you sell a security at a loss and buy a substantially identical one within 30 days before or after the sale, the loss is disallowed for tax purposes. The rule applies across accounts, including IRAs, and a dividend reinvestment counts as a purchase.",
    },
  ],
  sources: [
    {
      label: "IRS — Topic No. 409, Capital gains and losses",
      href: "https://www.irs.gov/taxtopics/tc409",
      note: "holding period, short-term vs long-term, and the loss limitation",
      gov: true,
    },
    {
      label: "IRS — Topic No. 425, Passive activities and the net investment income tax",
      href: "https://www.irs.gov/taxtopics/tc425",
      note: "the 3.8% net investment income tax and its thresholds",
      gov: true,
    },
    {
      label: "IRS — Publication 550, Investment Income and Expenses",
      href: "https://www.irs.gov/publications/p550",
      note: "wash sales, basis, and how gains are reported on Form 8949",
      gov: true,
    },
    {
      label: "IRS Rev. Proc. 2025-32 — 2026 inflation adjustments",
      href: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",
      note: "the 2026 capital gain breakpoints",
      gov: true,
    },
  ],
  related: [
    {
      href: "/capital-gains-calculator",
      label: "Capital Gains Calculator",
      why: "Enter a gain, your taxable income and the holding period to see the tax.",
    },
    {
      href: "/tax-calculator",
      label: "Tax Calculator",
      why: "See your ordinary marginal rate, which is the rate a short-term gain uses.",
    },
  ],
};

export default function CapitalGainsGuide() {
  return <GuideDoc doc={doc} />;
}
