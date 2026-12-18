import GuideDoc from "../../../components/GuideDoc";
import { creditCardMinPayment, debtPayoff } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const usd2 = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const months = (m) => `${Math.floor(m / 12)} yr ${m % 12} mo`;

const BALANCES = [5000, 10000, 20000];
const APR = 24;
const min = BALANCES.map((b) => ({ b, r: creditCardMinPayment(b, APR) }));
const at29 = BALANCES.map((b) => ({ b, r: creditCardMinPayment(b, 29) }));
const fixed250 = debtPayoff(5000, APR, 250);
const fixedMin5k = creditCardMinPayment(5000, APR);

const doc = {
  slug: "credit-card-apr-minimum-payment-trap",
  title: "The Credit Card Minimum Payment Trap: 24% APR Math on $5K, $10K, $20K",
  h1: "The credit card minimum payment trap: what a 24% APR actually costs",
  description:
    "Daily periodic rate math at 24% and 29% APR, with CFPB-style minimum-payment worked tables for $5,000, $10,000 and $20,000 balances and the interest cost of paying only the minimum.",
  eyebrow: "Debt · APR and minimum payments",
  lede:
    "A 24% APR is not 24% of your balance once a year — it is about 0.0658% a day, charged on whatever balance you carried into the day, every day, until it is paid. Pay the minimum and the schedule stretches for years while the interest quietly becomes the largest item on the statement.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-guides.svg",
    alt: "Guide page illustration with an embedded data chart",
    width: 480,
    height: 240,
  },
  takeaways: [
    `A $5,000 balance at 24% APR paid at the minimum (2% of balance, $25 floor) takes ${months(min[0].r.months)} and costs ${usd(min[0].r.totalInterest)} in interest.`,
    `At $10,000 the minimum-payment schedule runs ${months(min[1].r.months)} with ${usd(min[1].r.totalInterest)} of interest; at $20,000, ${months(min[2].r.months)} and ${usd(min[2].r.totalInterest)}.`,
    `Fixing the payment at $250 a month clears the same $5,000 in ${months(fixed250.months)} with ${usd(fixed250.totalInterest)} of interest — ${usd(fixedMin5k.totalInterest - fixed250.totalInterest)} less.`,
    `At 29% APR the same $5,000 minimum-payment schedule becomes ${months(at29[0].r.months)} and ${usd(at29[0].r.totalInterest)} — five points of APR is worth ${usd(at29[0].r.totalInterest - min[0].r.totalInterest)}.`,
    "The minimum is a percentage of a shrinking balance, so the payment falls as you pay it down; the schedule gets longer precisely when you are making progress.",
  ],
  chart: {
    kind: "bar",
    title: "Interest paid when you only pay the minimum (24% APR)",
    alt: "Bar chart of total interest paid at 24 percent APR when paying only the minimum on 5,000, 10,000 and 20,000 dollar card balances",
    bars: [
      { label: "$5,000", value: min[0].r.totalInterest, color: "#94A3B8" },
      { label: "$10,000", value: min[1].r.totalInterest, color: "#64748B" },
      { label: "$20,000", value: min[2].r.totalInterest, color: "#0F766E" },
    ],
    caption:
      "Minimum payment modelled as 2% of the outstanding balance with a $25 floor — the common structure, not every issuer's. Interest is charged monthly at APR/12 on the remaining balance.",
  },
  sections: [
    {
      h2: "How an APR becomes a daily rate",
      paras: [
        "The annual percentage rate is divided to get the rate applied to your balance. Most issuers use a daily periodic rate: APR divided by 365. At 24% that is 0.0658% a day. The interest for a statement cycle is the average daily balance times that rate times the number of days in the cycle.",
        "Because interest is added to the balance, next month's interest is charged on last month's interest. That compounding is what makes the payoff schedule so long at these rates — the balance is not just being repaid, it is being charged rent while it waits.",
      ],
    },
    {
      h2: "The minimum payment is a percentage, not a plan",
      paras: [
        "A typical minimum is 2% of the balance with a floor around $25, plus any new interest and fees. The important property is that the minimum is a percentage of what you owe — so as the balance falls, the minimum falls with it, and the payoff stretches out.",
        "That is the trap. A cardholder who pays the minimum is doing what the issuer asked and still ends up paying for years. The minimum is designed to keep the account open and the interest flowing, not to retire the debt on a schedule.",
      ],
    },
    {
      h2: "Worked: $5,000, $10,000 and $20,000 at 24% APR",
      table: {
        head: ["Balance", "First-month minimum", "Months to clear", "Total interest", "Total paid"],
        rows: min.map((x) => [
          usd(x.b),
          usd2(Math.max(x.b * 0.02, 25)),
          String(x.r.months) + ` (${months(x.r.months)})`,
          usd(x.r.totalInterest),
          usd(x.r.totalPaid),
        ]),
        note:
          "Modelled as 2% of the outstanding balance with a $25 floor, interest at APR/12 monthly, no new charges. Issuer minimums vary; the shape of the result does not.",
      },
      paras: [
        `Double the balance and the interest more than doubles, because the minimum payment percentage keeps the payoff schedule long while the balance is larger for longer: $5,000 costs ${usd(min[0].r.totalInterest)} of interest, $20,000 costs ${usd(min[2].r.totalInterest)}.`,
        "That non-linearity is the reason minimum-payment math surprises people. The percentage is fixed, so a bigger balance does not get a proportionally bigger payment.",
      ],
    },
    {
      h2: "Fixed payment versus minimum",
      table: {
        head: ["$5,000 at 24% APR", "Monthly payment", "Months to clear", "Total interest"],
        rows: [
          ["Minimum only (2%, $25 floor)", "Starts at $100, falls each month", String(fixedMin5k.months), usd(fixedMin5k.totalInterest)],
          ["Fixed $250 a month", "$250", String(fixed250.months), usd(fixed250.totalInterest)],
        ],
        note:
          "The fixed payment is the entire intervention: same balance, same rate, same card — only the payment rule changes.",
      },
      paras: [
        `Fixing the payment at $250 clears the balance in ${months(fixed250.months)} instead of ${months(fixedMin5k.months)} and saves ${usd(fixedMin5k.totalInterest - fixed250.totalInterest)} of interest. Nothing about the rate changed.`,
        "That is the cheapest lever available: a standing fixed payment. It costs no fee, requires no approval, and removes the declining-minimum mechanic entirely.",
      ],
    },
    {
      h2: "Why 29% is not just 'five points worse'",
      paras: [
        `At 29% APR the same $5,000 minimum-payment schedule runs ${months(at29[0].r.months)} and ${usd(at29[0].r.totalInterest)} of interest, against ${months(min[0].r.months)} and ${usd(min[0].r.totalInterest)} at 24%. The extra five points cost ${usd(at29[0].r.totalInterest - min[0].r.totalInterest)} on a $5,000 balance.`,
        "Rate differences compound through time, not just through the balance. A few points of APR on a balance you are only minimum-paying is worth more than most people expect, which is why a balance transfer to a lower rate can be worth the fee — if the payment stays fixed and the card is not used for new charges.",
      ],
    },
    {
      h2: "What actually changes the number",
      bullets: [
        "Fix the payment amount instead of letting it float with the balance.",
        "Send extra to principal; every dollar above the minimum removes interest for the rest of the schedule.",
        "Stop new charges on the card while paying it down — new purchases usually start accruing interest immediately when a balance is carried.",
        "Compare a balance transfer on total cost: the fee (commonly a percentage of the amount transferred) against the interest you would have paid at the current APR.",
        "Call the issuer and ask for a lower APR; it is a request, not a guarantee, and it costs a phone call.",
      ],
    },
    {
      h2: "What the statement tells you, and what it hides",
      paras: [
        "The statement shows the balance, the minimum payment and the interest charged in the cycle. It does not show the payoff date, because a minimum payment has no payoff date — it has a declining amount that keeps the account open for years. The single most useful thing you can compute for yourself is the fixed payment that clears the balance inside a term you choose, and then set it up as a standing payment.",
        "The second hidden number is the grace period. When you carry a balance, new purchases usually start accruing interest from the transaction date rather than the statement date, so spending on the card while carrying a balance costs more than the headline APR suggests. That is why the standard advice is to stop new charges on the card while a balance is being repaid.",
      ],
    },
    {
      h2: "A plan for a card balance you cannot clear immediately",
      bullets: [
        "Fix the payment at an amount above the minimum and automate it for the due date.",
        "List every card with its balance, APR and minimum — one page, sorted by APR.",
        "Send every spare dollar to the highest-rate card and leave the others at the minimum.",
        "Ask the issuer for a lower rate once per year; it costs a call and sometimes works.",
        "Check whether a balance transfer's fee is smaller than the interest you would pay on the current card over the same period.",
        "Before anything is due, stop using the card — the plan only works if the balance stops growing.",
      ],
    },
  ],
  faq: [
    {
      q: "How long does it take to pay off a credit card paying only the minimum?",
      a: `It depends on the balance and the minimum rule. At 24% APR with a 2% minimum and $25 floor, $5,000 takes ${fixedMin5k.months} months, $10,000 takes ${min[1].r.months} and $20,000 takes ${min[2].r.months}. Because the minimum shrinks with the balance, the schedule gets longer than a fixed payment would.`,
    },
    {
      q: "How is credit card interest calculated?",
      a: "Most issuers use a daily periodic rate — the APR divided by 365 — applied to your average daily balance for the number of days in the billing cycle. Interest is added to the balance, so next month's interest is charged on it too.",
    },
    {
      q: "Is a balance transfer worth it?",
      a: "Compare the transfer fee against the interest you would pay at your current APR for the same payoff period. A transfer to a lower rate can save money if you fix the payment and stop using the card for new purchases; the fee is charged up front and is usually a percentage of the amount moved.",
    },
    {
      q: "What payment should I make on a credit card?",
      a: "Pick a fixed amount rather than the minimum — something that clears the balance in a term you choose — and automate it for the due date. On a $5,000 balance at 24% APR, $250 a month clears it in " + fixed250.months + " months; the declining minimum takes " + fixedMin5k.months + ". Use the credit card payoff calculator to find the fixed payment for your own balance and target date.",
    },
  ],
  sources: [
    {
      label: "Consumer Financial Protection Bureau — Credit cards",
      href: "https://www.consumerfinance.gov/consumer-tools/credit-cards/",
      note: "how minimum payments and interest are calculated, and your rights on a card",
      gov: true,
    },
    {
      label: "CFPB — What is a credit card APR?",
      href: "https://www.consumerfinance.gov/ask-cfpb/what-is-the-difference-between-a-credit-card-interest-rate-and-a-credit-card-apr-en-45/",
      note: "APR, daily periodic rate and how interest is applied",
      gov: true,
    },
    {
      label: "CFPB — Credit card agreements database",
      href: "https://www.consumerfinance.gov/credit-cards/agreements/",
      note: "the actual minimum payment and interest terms an issuer uses",
      gov: true,
    },
    {
      label: "Federal Reserve — Consumer credit outstanding",
      href: "https://www.federalreserve.gov/releases/g19/",
      note: "revolving consumer credit balances and average rates",
      gov: true,
    },
  ],
  related: [
    {
      href: "/credit-card-payoff-calculator",
      label: "Credit Card Payoff Calculator",
      why: "Enter a balance, APR and fixed payment to see the payoff date and total interest.",
    },
    {
      href: "/debt-payoff-calculator",
      label: "Debt Payoff Calculator",
      why: "See how long several balances take and what an extra payment saves.",
    },
  ],
};

export default function CreditCardAprGuide() {
  return <GuideDoc doc={doc} />;
}
