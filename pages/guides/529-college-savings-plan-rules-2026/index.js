import GuideDoc from "../../../components/GuideDoc";
import { compoundInterest } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

const START = 2000;
const MONTHLY = 300;
const RETURN = 6;
const YEARS = 18;

const fin = compoundInterest(START, RETURN, YEARS, 12, MONTHLY);
const YS = Array.from({ length: YEARS + 1 }, (_, y) => y);
const balanceSeries = YS.map((y) => compoundInterest(START, RETURN, y, 12, MONTHLY).futureValue);
const contributedSeries = YS.map((y) => START + MONTHLY * 12 * y);

const ROTH_CAP = 35000;

const doc = {
  slug: "529-college-savings-plan-rules-2026",
  title: "529 College Savings Plan Rules 2026: Growth, Tax and the Roth Rollover",
  h1: "529 college savings plan rules in 2026: tax-free growth and the Roth rollover",
  description:
    "How a 529 grows tax-free, what qualified expenses cover, the SECURE 2.0 529-to-Roth IRA rollover rules ($35,000 lifetime cap), and an 18-year contribution worked example.",
  eyebrow: "Investing & retirement · 529 plans",
  lede:
    "A 529 plan is a state-sponsored investment account with one tax rule at its center: growth inside it is tax-free if the withdrawals are used for qualified education costs. Since 2024 it has a second exit — a limited rollover into the beneficiary's Roth IRA — and the conditions on that are stricter than most summaries suggest.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-investing-retirement.svg",
    alt: "Chart graphic showing compounding growth with contributions and an employer match",
    width: 480,
    height: 240,
  },
  takeaways: [
    `Saving ${usd(MONTHLY)} a month for 18 years at an assumed ${RETURN}% return turns ${usd(START + MONTHLY * 12 * YEARS)} of contributions into ${usd(fin.futureValue)} — ${usd(fin.interestEarned)} of tax-free growth.`,
    "Qualified withdrawals are free of federal tax; non-qualified withdrawals are taxed on earnings plus a 10% penalty on the earnings.",
    "Under SECURE 2.0, up to $35,000 of an unused 529 can be rolled into the beneficiary's Roth IRA, per beneficiary, over their lifetime.",
    "The rollover has conditions: the account must be at least 15 years old, contributions from the last five years are excluded, and the annual rollover is capped by the Roth IRA contribution limit.",
    "Many states offer a state tax deduction or credit for contributions, sometimes only for their own plan — check your state's rule before choosing a plan.",
  ],
  chart: {
    kind: "line",
    title: "529 growth: $2,000 start plus $300 a month for 18 years at 6%",
    alt: "Line chart of 529 plan balance against total contributions over 18 years",
    series: [
      { name: "Balance", color: "#10B981", points: balanceSeries, display: usd(fin.futureValue) },
      { name: "Contributions", color: "#94A3B8", points: contributedSeries, display: usd(fin.totalContributions) },
    ],
    caption:
      "An assumed 6% annual return, compounded monthly. A projection is a test of assumptions, not a prediction: the actual return path decides the outcome.",
  },
  sections: [
    {
      h2: "How a 529 grows",
      paras: [
        "Contributions go into an investment account — a target-enrollment fund that de-risks over time, or a menu of index funds — and are invested like any brokerage account. The tax benefit is on the growth: dividends, interest and capital gains are not taxed while they stay in the account, and withdrawals are tax-free when they pay qualified education expenses.",
        "That tax-free treatment is the whole value. On the projection above the contributions are " + usd(fin.totalContributions) + " and the growth is " + usd(fin.interestEarned) + " — the growth is the part that would otherwise be taxed year by year.",
      ],
    },
    {
      h2: "What qualified expenses include",
      bullets: [
        "Tuition and fees at an eligible institution, including colleges, universities and many vocational schools.",
        "Books, supplies and equipment required for enrollment.",
        "Room and board, up to the school's published cost of attendance, for at least half-time students.",
        "A computer and internet access used primarily by the student.",
        "K-12 tuition, up to $10,000 a year — a use added by the 2017 tax law and adopted by the states at different times.",
        "Qualified student loan repayment, subject to a lifetime limit per beneficiary.",
      ],
      paras: [
        "Expenses that do not qualify include travel, insurance, health costs and most extracurricular fees. A non-qualified withdrawal is taxed on the earnings portion plus a 10% additional tax on those earnings — the principal portion was already taxed when you contributed it, so only the growth is exposed.",
      ],
    },
    {
      h2: "The SECURE 2.0 Roth IRA rollover, and its conditions",
      paras: [
        "Since 2024 an unused 529 can move money into the beneficiary's Roth IRA. The lifetime cap is $" + ROTH_CAP.toLocaleString("en-US") + " per beneficiary. The mechanics matter more than the headline: the 529 account must have been open at least 15 years, and contributions made to it in the last five years are not eligible — counting both contributions and their earnings.",
        "The rollover is also subject to the Roth IRA annual contribution limit and requires the beneficiary to have earned income at least equal to the amount rolled over. That means it is a slow transfer, not a lump-sum escape: at an annual limit in the thousands, moving the whole $35,000 takes several years, and each year's rollover uses up that year's Roth capacity.",
        "It is a useful exit for leftover money rather than a reason to over-fund. If the student does not attend college, a better first step is usually to change the beneficiary to a sibling or another eligible family member, which keeps the account intact.",
      ],
      table: {
        head: ["Rollover condition", "Rule"],
        rows: [
          ["Lifetime cap", usd(ROTH_CAP) + " per beneficiary"],
          ["Account age", "At least 15 years since the 529 was opened"],
          ["Contribution seasoning", "Contributions in the last 5 years are ineligible"],
          ["Annual amount", "Subject to the Roth IRA contribution limit, and the beneficiary needs earned income"],
          ["Tax treatment", "Rollover is not a distribution for tax purposes"],
        ],
        note: "Rules for the 529-to-Roth rollover were added by SECURE 2.0 and implemented by the states, which administer the plans — confirm your plan's own guidance before moving money.",
      },
    },
    {
      h2: "State tax benefits and choosing a plan",
      paras: [
        "States sponsor 529s and many offer a state income tax deduction or credit for contributions. Some limit the benefit to their own plan; others let you claim it for any plan. This is the one place where the choice of plan is not purely about fees and investment options — a state deduction can outweigh a modest fee difference.",
        "You can fund any state's plan, and the money can be used at institutions nationwide. The decision tree is short: check your state's deduction and whether it is plan-restricted; compare the total fees and target-enrollment glide path; and confirm the beneficiary designation. If your state gives no benefit, pick on cost and investment quality alone.",
      ],
    },
    {
      h2: "Worked: what the projections say and do not say",
      table: {
        head: ["Line", "Amount"],
        rows: [
          ["Starting balance", usd(START)],
          ["Monthly contribution for 18 years", usd(MONTHLY)],
          ["Total contributions", usd(fin.totalContributions)],
          ["Projected balance at an assumed " + RETURN + "%", usd(fin.futureValue)],
          ["Growth (tax-free)", usd(fin.interestEarned)],
        ],
        note: "Monthly compounding at a constant assumed return. The real sequence of returns will differ, and a target-enrollment fund reduces equity exposure as the enrollment year approaches.",
      },
      paras: [
        "The gap between contributions and balance is the point of the account. A saver who puts the same money in a taxable brokerage pays tax on dividends and gains each year, which reduces the amount that compounds from then on.",
        "The other half of the calculation is the liability. College costs rise, and the projection is a savings plan rather than a price quote: the useful output is the shortfall against a target, which is what the 529 calculator solves for.",
      ],
    },
    {
      h2: "What happens if you over-fund",
      paras: [
        "Over-funding is a common outcome of a good problem — a student who wins a scholarship, chooses a cheaper school, or does not attend. There are four exits, in order of how much they cost: change the beneficiary to another eligible family member, use the money for graduate school or qualified apprenticeship programs, roll up to " + usd(ROTH_CAP) + " into the beneficiary's Roth IRA over time, or take a non-qualified withdrawal.",
        "Only the last one is expensive. A non-qualified withdrawal is taxable on the earnings portion, plus a 10% additional tax on those earnings; the contributions come out tax-free because they were already taxed. A scholarship can also be treated as a qualified expense for the amount of the award, which allows a withdrawal of that amount without the penalty — though the earnings are still taxable.",
        "Changing the beneficiary is usually the cheapest fix and does not require a new account. A grandparent who funded a 529 for one child can move it to a cousin, a sibling, or themselves if they go back to school. The transfer is a change of beneficiary on the existing account, which keeps the investment history and the account's age intact — relevant if the 529-to-Roth rollover is ever considered, since that requires a 15-year-old account.",
        "The one exit to avoid is a panic withdrawal in a bad market. A non-qualified distribution taken after a drop locks in both the loss and the penalty; waiting for a better year, or reassigning the beneficiary, preserves more of the account.",
      ],
    },
  ],
  faq: [
    {
      q: "Can a 529 be rolled into a Roth IRA?",
      a: `Yes, up to ${usd(ROTH_CAP)} per beneficiary over their lifetime under SECURE 2.0. The 529 must have been open at least 15 years, contributions made in the last five years are not eligible, and each year's rollover is limited by the Roth IRA contribution limit. The beneficiary must have earned income, and the receiving account has to be in the beneficiary's name.`,
    },
    {
      q: "What happens if the child does not go to college?",
      a: "You can change the beneficiary to another eligible family member — a sibling, a cousin, yourself — without triggering tax. If the money is not used for education, the earnings portion of a non-qualified withdrawal is taxable plus a 10% additional tax on the earnings. The principal was already taxed, so only the growth is penalised.",
    },
    {
      q: "Does a 529 deduction reduce federal tax?",
      a: "No. The 529 benefit is on the growth: qualified withdrawals are free of federal tax. State income tax is separate — many states allow a deduction or credit for contributions, sometimes only for their own plan. Check your state's rule before choosing where to open the account.",
    },
  ],
  sources: [
    {
      label: "IRS — Qualified tuition programs (529 plans)",
      href: "https://www.irs.gov/taxtopics/tc310",
      note: "how qualified tuitions programs are taxed and what qualified expenses cover",
      gov: true,
    },
    {
      label: "IRS — Publication 970, Tax Benefits for Education",
      href: "https://www.irs.gov/publications/p970",
      note: "529 distributions, qualified expenses and the 10% additional tax",
      gov: true,
    },
    {
      label: "IRS — 529 plan distributions and the Roth IRA rollover",
      href: "https://www.irs.gov/newsroom/529-plans-and-the-roth-ira-rollover",
      note: "the SECURE 2.0 rollover conditions and the $35,000 lifetime cap",
      gov: true,
    },
    {
      label: "SEC — An introduction to 529 plans",
      href: "https://www.sec.gov/resources-for-investors/investor-alerts-bulletins/investor-bulletin-introduction-529-plans",
      note: "plan fees, investment options and state tax benefits",
      gov: true,
    },
  ],
  related: [
    {
      href: "/529-calculator",
      label: "529 Calculator",
      why: "Project a 529 balance and compare it with a college cost target.",
    },
    {
      href: "/compound-interest-calculator",
      label: "Compound Interest Calculator",
      why: "See the growth curve behind any contribution schedule.",
    },
  ],
};

export default function College529Guide() {
  return <GuideDoc doc={doc} />;
}
