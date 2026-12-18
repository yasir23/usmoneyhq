import GuideDoc from "../../../components/GuideDoc";
import { cdMaturity, compoundInterest } from "../../../lib/calc";

const PRINCIPAL = 25000;
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const usd2 = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Assumed rates — labelled as assumptions everywhere they appear. */
const HYSA_APY = 4.0;
const CD_APY = 4.5;
const TBILL_APY = 4.3;

const hysa = compoundInterest(PRINCIPAL, HYSA_APY, 1, 12, 0);
const cd = cdMaturity(PRINCIPAL, CD_APY, 12);
const tbill = cdMaturity(PRINCIPAL, TBILL_APY, 12);

const doc = {
  slug: "high-yield-savings-vs-cd-2026",
  title: "High-Yield Savings vs CD vs Treasury Bills in 2026: The Real Math",
  h1: "High-yield savings vs CD vs Treasury bills: the real math in 2026",
  description:
    "HYSA, CD ladder and Treasury bill math on $25,000 — assumed-rate comparison, the FDIC $250,000 insurance rules, Form 1099-INT tax treatment and where each one wins.",
  eyebrow: "Banking & savings · 2026",
  lede:
    "Three accounts, three contracts. A savings account pays a variable rate and lets you withdraw tomorrow; a CD pays a fixed rate and charges you for leaving; a Treasury bill is sold at a discount, is exempt from state income tax, and settles through TreasuryDirect. The arithmetic is easy — the contract is the decision.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-banking-savings.svg",
    alt: "Chart graphic comparing a high-yield savings balance against a national-average account",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On $25,000 for one year, an assumed 4.50% CD returns ${usd2(cd.maturity)} and an assumed 4.00% HYSA returns ${usd2(hysa.futureValue)} — a difference of ${usd2(cd.maturity - hysa.futureValue)}.`,
    `Treasury bill interest is exempt from state and local income tax; bank interest is not, and arrives on Form 1099-INT.`,
    `FDIC insurance covers $250,000 per depositor, per insured bank, per ownership category — the limit is per bank, not per account.`,
    "A CD's early-withdrawal penalty can erase the yield advantage in a single unplanned withdrawal, which is the real reason to keep an emergency fund liquid.",
    "A ladder does not raise your average rate by itself; it buys a recurring decision point so you are never locked into one rate for the whole balance.",
  ],
  chart: {
    kind: "bar",
    title: "One year on $25,000 at assumed rates (2026)",
    alt: "Bar chart comparing one-year balances for a high-yield savings account, a 12-month CD and a 12-month Treasury bill on 25,000 dollars",
    bars: [
      { label: "HYSA 4.00%", value: hysa.futureValue, color: "#64748B", display: usd2(hysa.futureValue) },
      { label: "CD 4.50%", value: cd.maturity, color: "#10B981", display: usd2(cd.maturity) },
      { label: "T-bill 4.30%", value: tbill.maturity, color: "#94A3B8", display: usd2(tbill.maturity) },
    ],
    caption:
      "Rates are assumptions chosen to make the arithmetic checkable, not quotes. HYSA compounded monthly; CD and T-bill shown as an annual effective yield for comparison. Your own rate goes in the calculators.",
  },
  sections: [
    {
      h2: "Three ways to hold cash, three different contracts",
      paras: [
        "A high-yield savings account is a demand deposit: the rate is variable, the bank can change it, and you can move the money out whenever you want. That flexibility is priced — the APY is usually below what the same institution pays on a term deposit.",
        "A certificate of deposit fixes both sides: the rate and the term. In exchange for leaving the money alone, you get a stated maturity value, and leaving early usually costs several months of interest. A Treasury bill is a short-term government obligation sold at a discount to face value; it matures at face value and the difference is your interest.",
      ],
    },
    {
      h2: "The FDIC limit is per depositor, per bank, per category",
      paras: [
        "FDIC insurance covers $250,000 per depositor, per insured bank, per ownership category. That last clause carries the weight: singly-owned accounts, joint accounts and certain retirement accounts are separate categories, so one person can be covered for more than $250,000 at a single bank by holding the money in different ownership forms.",
        "Two practical consequences follow. First, $600,000 in one person's name at one bank is $350,000 uninsured — spreading it across banks is the fix, and each bank's limit starts fresh. Second, Treasury bills are not FDIC-insured at all: they are direct obligations of the US government and carry its full faith and credit instead. The risk being managed is the institution's, not the government's.",
      ],
    },
    {
      h2: "Worked example: $25,000 for one year",
      table: {
        head: ["Option", "Assumed rate", "Balance after 1 year", "Interest", "Access"],
        rows: [
          ["High-yield savings", "4.00% APY", usd2(hysa.futureValue), usd2(hysa.interestEarned), "Any day"],
          ["12-month CD", "4.50% APY", usd2(cd.maturity), usd2(cd.interest), "At maturity; penalty to break"],
          ["12-month T-bill", "4.30%", usd2(tbill.maturity), usd2(tbill.interest), "Maturity, or sell on the secondary market"],
        ],
        note:
          "Rates are assumptions, not quotes. The CD is quoted as an APY, so one year is exactly 1.045 × principal; the HYSA is compounded monthly at the same stated APY.",
      },
      paras: [
        "The spread between the best and worst of the three is " + usd2(cd.maturity - hysa.futureValue) + " on $25,000 for a year. That is the entire yield difference — which is the point: the rate choice matters less than the access choice, because a penalty on a broken CD costs more than the spread.",
        "Part-year terms need the fractional power rather than a simple division. A six-month CD at " + CD_APY.toFixed(2) + "% APY is worth " + usd2(cdMaturity(PRINCIPAL, CD_APY, 6).maturity) + ", not half the annual interest, because the annual yield already contains compounding.",
      ],
    },
    {
      h2: "The tax line: Form 1099-INT and what is exempt",
      paras: [
        "Interest from a savings account or a CD is ordinary income in the year it is credited, whether you withdraw it or leave it in the account. The bank reports it on Form 1099-INT once the interest exceeds the de minimis threshold, and it is taxed at your federal marginal rate plus your state's rate.",
        "Treasury bill interest is different in one specific way: it is exempt from state and local income tax. It is still federal taxable income and still reported — on Form 1099-INT or 1099-B depending on how the bill was held — but a state like California or New York cannot tax it. At a high state rate that exemption can be worth more than the yield gap between a T-bill and a CD.",
      ],
    },
    {
      h2: "What a CD ladder changes, and what it does not",
      paras: [
        "Splitting $30,000 into three $10,000 CDs maturing in six, twelve and twenty-four months means one rung matures every six months. That gives you a recurring decision point: you can reinvest at whatever is offered then, or take the cash without breaking a penalty.",
        "It does not raise your average rate on its own. A ladder trades a little yield for optionality — the option to change your mind every six months. Whether that is worth it depends on when you might need the money, which is a question about your plans rather than about the rate market.",
      ],
    },
    {
      h2: "How to choose between them",
      bullets: [
        "Money you might need inside 30 days belongs in a savings account, not a CD and not a T-bill.",
        "Money with a known date — a tax bill, a tuition payment, a down payment — matches a CD or a T-bill maturing just before that date.",
        "If your state has a high income tax, compare a T-bill against a CD on an after-state-tax basis rather than on quoted yield.",
        "Keep each bank under the $250,000 per depositor, per bank, per category limit; check the FDIC's BankFind tool for the institution's insurance status.",
        "Confirm the institution is federally insured before moving money, and check whether the advertised rate applies to the balance you actually have.",
      ],
    },
    {
      h2: "What the quoted APY does not tell you",
      paras: [
        "An advertised rate is a price for a product with conditions. On a savings account, the conditions are usually a minimum balance to earn the stated APY, a promotional period for new money, or a requirement to hold a linked checking account. A rate quoted on the top tier of a balance table is not the rate an account with a smaller deposit earns, and it is not a promise about next year — a savings rate is variable and the bank can change it whenever it likes.",
        "On a CD the conditions are starker: the rate is fixed for the term, the term is fixed, and breaking it costs a stated penalty measured in months of interest. Some of the highest advertised CD rates are for terms or balance tiers most savers do not fit — a 5-year term is a long lock for money that might be needed for a house or a car.",
        "The practical test is to read the disclosure rather than the headline: what balance earns the APY, how long the rate is guaranteed, and what leaving early costs. For the yield to be real, the account has to be one you would still choose if the headline rate were 50 basis points lower.",
      ],
    },
  ],
  faq: [
    {
      q: "Is a high-yield savings account as safe as a CD?",
      a: "Both are deposits at an insured bank and both are covered by FDIC insurance up to $250,000 per depositor, per bank, per ownership category. The difference is the contract, not the safety: the savings rate can change at any time and the money is available immediately, while a CD fixes the rate and charges a penalty for early withdrawal.",
    },
    {
      q: "Are Treasury bills taxed at the state level?",
      a: "No. Interest on Treasury bills is exempt from state and local income tax. It is still subject to federal income tax and is reported to you on a 1099. Bank interest from a savings account or CD is fully taxable at both the federal and state level.",
    },
    {
      q: "What happens if my deposit is over $250,000 at one bank?",
      a: "Only the balance above the limit at that bank, in that ownership category, is uninsured. The standard fix is to spread the money across more than one insured bank, because each bank carries its own $250,000 limit per depositor. Joint accounts and certain retirement accounts are separate ownership categories with their own limits.",
    },
  ],
  sources: [
    {
      label: "FDIC — Deposit Insurance FAQs",
      href: "https://www.fdic.gov/resources/deposit-insurance/faq/",
      note: "the $250,000 per depositor, per insured bank, per ownership category limit",
      gov: true,
    },
    {
      label: "FDIC BankFind Suite",
      href: "https://banks.data.fdic.gov/bankfind-suite/bankfind",
      note: "confirm an institution is federally insured before depositing",
      gov: true,
    },
    {
      label: "TreasuryDirect — Treasury bills",
      href: "https://www.treasurydirect.gov/marketable-securities/treasury-bills/",
      note: "how bills are sold at a discount, minimum purchase and maturity",
      gov: true,
    },
    {
      label: "IRS — Topic No. 403, Interest received",
      href: "https://www.irs.gov/taxtopics/tc403",
      note: "interest is taxable income; reported on Form 1099-INT",
      gov: true,
    },
    {
      label: "IRS — Publication 550, Investment Income and Expenses",
      href: "https://www.irs.gov/publications/p550",
      note: "state tax exemption for US Treasury obligations",
      gov: true,
    },
  ],
  related: [
    {
      href: "/high-yield-savings-calculator",
      label: "High-Yield Savings Calculator",
      why: "Compare your APY against a national-average account and see the balance by year.",
    },
    {
      href: "/cd-calculator",
      label: "CD Calculator",
      why: "Maturity value and interest earned for any term from three to sixty months.",
    },
  ],
};

export default function HighYieldVsCdGuide() {
  return <GuideDoc doc={doc} />;
}
