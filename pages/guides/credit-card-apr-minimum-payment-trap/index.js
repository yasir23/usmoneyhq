import GuideDoc from "../../../components/GuideDoc";
import { debtPayoff } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const usd2 = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const months = (m) => `${Math.floor(m / 12)} yr ${m % 12} mo`;

const BALANCES = [5000, 10000, 20000];

/**
 * Month-by-month payoff simulation with a pluggable payment rule.
 *
 * WHY THE RULE IS A PARAMETER: the previous version of this page modelled a
 * "minimum" as a flat 2% of the balance at 24% APR. That payment equals the
 * monthly interest (2.00% exactly), so the balance never falls — and at 24.99%
 * (2.08% a month) it is BELOW the interest, so the balance grows. The loop then
 * ran to its 600-month cap and the page quoted "600 months / $80,796 interest"
 * as if that were a payoff. It is not a payoff; it is an artifact of the cap.
 * So the page now shows three real rules side by side:
 *   1. flat 2% of balance  — at >= 24% APR this does not amortise at all
 *   2. issuer formula      — 1% of principal + that month's interest (+ fees)
 *   3. fixed payment       — a flat dollar amount that clears the balance
 */
function simulate(balance, apr, paymentFor) {
  const r = apr / 100 / 12;
  let b = balance;
  let monthsRun = 0;
  let interest = 0;
  let paid = 0;
  let firstPayment = 0;
  let firstInterest = 0;
  while (b > 0.005 && monthsRun < 600) {
    const i = b * r;
    const pay = Math.min(b + i, paymentFor(b, i));
    if (monthsRun === 0) {
      firstPayment = pay;
      firstInterest = i;
    }
    interest += i;
    paid += pay;
    b = b + i - pay;
    monthsRun++;
  }
  return {
    months: monthsRun,
    interest: Math.round(interest),
    paid: Math.round(paid),
    balanceEnd: Math.round(b),
    firstPayment,
    firstInterest,
    cleared: b <= 0.005,
  };
}

const APR = 24;
const flat2 = (b) => Math.max(b * 0.02, 25);
const issuerMin = (b, i) => Math.max(b * 0.01 + i, 25);

// flat 2% at 24% — payment equals interest, balance never moves
const flat24 = BALANCES.map((b) => ({ b, r: simulate(b, APR, flat2) }));
// flat 2% at 24.99% — payment is BELOW interest, balance grows
const flat2499 = BALANCES.map((b) => ({ b, r: simulate(b, 24.99, flat2) }));
// issuer formula at 24% and at 29%
const issuer24 = BALANCES.map((b) => ({ b, r: simulate(b, APR, issuerMin) }));
const issuer29 = BALANCES.map((b) => ({ b, r: simulate(b, 29, issuerMin) }));

// balance path for $5,000 on a flat 2% payment at 24.99% over 12 months
const growthPath = (() => {
  const r = 24.99 / 100 / 12;
  let b = 5000;
  const path = [];
  for (let k = 0; k < 12; k++) {
    const i = b * r;
    b = b + i - Math.max(b * 0.02, 25);
    path.push(Math.round(b));
  }
  return path;
})();

// fixed payments: same 26-month target on 5k / 10k / 20k, plus 24.99% case
const fixed = [
  { balance: 5000, apr: 24, pay: 250, r: debtPayoff(5000, 24, 250) },
  { balance: 10000, apr: 24, pay: 500, r: debtPayoff(10000, 24, 500) },
  { balance: 20000, apr: 24, pay: 1000, r: debtPayoff(20000, 24, 1000) },
];
const fixed2499 = { balance: 9000, apr: 24.99, pay: 300, r: debtPayoff(9000, 24.99, 300) };

const doc = {
  slug: "credit-card-apr-minimum-payment-trap",
  title: "Credit Card Minimum Payment Math at 24% APR: 2% vs Issuer Minimum vs Fixed",
  h1: "The credit card minimum payment trap: what a 24% APR actually does",
  description:
    "Why a flat 2% minimum payment is below the interest at 24.99% APR (negative amortization), how real issuer minimums work (1% of principal plus interest), and the fixed payments that actually clear $5,000, $10,000 and $20,000 balances.",
  eyebrow: "Debt · APR and minimum payments",
  lede:
    "A 24% APR is about 0.0658% a day on whatever balance you carried into the day. That makes the monthly interest rate 2.00% — which is exactly why the common rule of thumb \"pay 2% of the balance\" does not pay the card off at all: at 24% the whole payment is interest, and at 24.99% it is less than the interest.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-guides.svg",
    alt: "Guide page illustration with an embedded data chart",
    width: 480,
    height: 240,
  },
  takeaways: [
    `At 24% APR the monthly interest rate is exactly 2.00%: a flat 2% minimum pays${usd2(flat24[0].r.firstInterest)} of interest with a $100 payment on $5,000 and leaves the balance unchanged at ${usd(flat24[0].r.balanceEnd)}.`,
    `At 24.99% APR the interest on $5,000 is ${usd2(flat2499[0].r.firstInterest)} against a $100 payment — the balance grows ${usd2(flat2499[0].r.firstInterest - 100)} in month one and reaches ${usd(growthPath[11])} after a year (negative amortization).`,
    `A real issuer minimum is about 1% of principal plus that month's interest: on $5,000 at 24% that is ${usd(issuer24[0].r.firstPayment)} the first month, and the balance clears in ${months(issuer24[0].r.months)} with ${usd(issuer24[0].r.interest)} of interest.`,
    `A fixed payment beats any minimum: $250 a month clears $5,000 at 24% in ${months(fixed[0].r.months)} for ${usd(fixed[0].r.totalInterest)} of interest; $500 clears $10,000 and $1,000 clears $20,000 in the same ${fixed[0].r.months} months.`,
    `At 29% APR the issuer minimum on $5,000 stretches to ${months(issuer29[0].r.months)} and ${usd(issuer29[0].r.interest)} of interest — ${usd(issuer29[0].r.interest - issuer24[0].r.interest)} more than at 24%.`,
  ],
  chart: {
    kind: "bar",
    title: "Total interest at the issuer minimum (1% + interest), 24% APR",
    alt: "Bar chart of total interest paid at 24 percent APR under a 1% of principal plus interest minimum payment on 5,000, 10,000 and 20,000 dollar card balances",
    bars: issuer24.map((x, i) => ({
      label: usd(x.b),
      value: x.r.interest,
      color: i === 0 ? "#94A3B8" : i === 1 ? "#64748B" : "#0F766E",
      display: usd(x.r.interest),
    })),
    caption:
      "Issuer-style minimum modelled as 1% of principal plus the month's interest with a $25 floor, interest at APR/12 monthly, no new charges. A fixed payment clears the same balances in 26 months for " +
      usd(fixed[0].r.totalInterest) + " / " + usd(fixed[1].r.totalInterest) + " / " + usd(fixed[2].r.totalInterest) + ".",
  },
  sections: [
    {
      h2: "How an APR becomes a monthly rate",
      paras: [
        "The annual percentage rate is divided to get the rate applied to your balance. Most issuers use a daily periodic rate — APR divided by 365 — applied to the average daily balance for the days in the cycle. At 24% that is 0.0658% a day, which over a 30-day cycle comes to 1.97% and over a 365/12 month comes to exactly 2.00%.",
        "That single number, 2.00% a month, is the reason the 2% minimum rule of thumb fails. A payment equal to the interest pays the interest and nothing else: the principal never moves, and because interest is added to the balance, next month's interest is charged on the same balance again.",
      ],
    },
    {
      h2: "A flat 2% minimum is not a payoff schedule",
      paras: [
        `At 24% APR the arithmetic is exact: interest on $5,000 for a month is ${usd2(flat24[0].r.firstInterest)} and a flat 2% payment is $100. The balance after the payment is $5,000 — unchanged. Twelve months of that leaves $5,000. The card is not being paid off; it is being rented at 24% a year.`,
        `At 24.99% APR — the rate on many store cards — the monthly interest rate is 2.08%, which is more than the 2% payment. Interest on $5,000 is ${usd2(flat2499[0].r.firstInterest)} against a $100 payment, so the balance rises by ${usd2(flat2499[0].r.firstInterest - 100)} in the first month. Over twelve months the balance path is ${growthPath.slice(0, 4).map(usd).join(", ")}, then ${growthPath.slice(6, 8).map(usd).join(", ")}, ending at ${usd(growthPath[11])} — a higher balance than you started with.`,
        "This is negative amortization, and it is the real trap. A cardholder paying \"the minimum\" as they understand it can watch the balance go up while never missing a payment. The fix is not a bigger percentage of a shrinking base — it is a payment that exceeds the interest by a real amount.",
      ],
    },
    {
      h2: "What US issuers actually require",
      paras: [
        `Most US card agreements set the minimum as a formula, not a round percentage: roughly 1% of the principal balance, plus the interest charged that cycle, plus any late fees. On $5,000 at 24% that first payment is ${usd(issuer24[0].r.firstPayment)} — $50 of principal and $100 of interest — which does reduce the balance.`,
        `The formula is why the schedule is long but finite: ${months(issuer24[0].r.months)} and ${usd(issuer24[0].r.interest)} of interest on $5,000 at 24%, ${months(issuer24[1].r.months)} and ${usd(issuer24[1].r.interest)} on $10,000, and ${months(issuer24[2].r.months)} and ${usd(issuer24[2].r.interest)} on $20,000. The exact formula differs by issuer — the CFPB's credit card agreements database publishes the actual terms — so read yours rather than assuming.`,
      ],
      table: {
        head: ["Balance at 24% APR", "First minimum (1% + interest)", "Months to clear", "Total interest"],
        rows: issuer24.map((x) => [
          usd(x.b),
          usd(x.r.firstPayment),
          String(x.r.months) + ` (${months(x.r.months)})`,
          usd(x.r.interest),
        ]),
        note:
          "1% of principal plus the month's interest, $25 floor, no new charges, monthly compounding at APR/12. A flat 2% rule is not shown in this table because at 24% it never reduces the balance.",
      },
    },
    {
      h2: "Fixed payments that actually clear the balance",
      table: {
        head: ["Balance", "Fixed payment", "Months to clear", "Total interest", "Interest at issuer minimum"],
        rows: fixed.map((f, i) => [
          usd(f.balance),
          usd(f.pay) + "/mo",
          String(f.r.months) + ` (${months(f.r.months)})`,
          usd(f.r.totalInterest),
          usd(issuer24[i].r.interest),
        ]),
        note:
          "Same balance, same rate, same card — only the payment rule changes. $250 / $500 / $1,000 a month on $5,000 / $10,000 / $20,000 all clear in 26 months.",
      },
      paras: [
        `A fixed payment is the entire intervention. On $5,000 at 24%, $250 a month clears the card in ${months(fixed[0].r.months)} and costs ${usd(fixed[0].r.totalInterest)} of interest, against ${usd(issuer24[0].r.interest)} at the issuer minimum — a difference of ${usd(issuer24[0].r.interest - fixed[0].r.totalInterest)} for the same debt.`,
        `At 24.99% the same logic holds: $300 a month clears ${usd(fixed2499.balance)} in ${months(fixed2499.r.months)} with ${usd(fixed2499.r.totalInterest)} of interest. The payment is a decision you make once; the minimum is a formula that keeps the balance alive.`,
      ],
    },
    {
      h2: "Why 29% is not just 'five points worse'",
      paras: [
        `At 29% APR the monthly interest rate is 2.42%, so the issuer minimum — 1% of principal plus interest — still amortises but far more slowly: on $5,000 it runs ${months(issuer29[0].r.months)} and ${usd(issuer29[0].r.interest)} of interest, against ${months(issuer24[0].r.months)} and ${usd(issuer24[0].r.interest)} at 24%. The extra five points cost ${usd(issuer29[0].r.interest - issuer24[0].r.interest)}.`,
        "At 29% a flat 2% payment is far below the interest, so the balance compounds upward faster than at 24.99%. That is why the rate on a card matters most when you are only paying the minimum: the payment rule and the APR multiply each other.",
      ],
    },
    {
      h2: "What actually changes the number",
      bullets: [
        "Fix the payment amount instead of letting it float with the balance — a flat dollar amount, automated for the due date.",
        "Send extra to principal; every dollar above the minimum removes interest for the rest of the schedule.",
        "Check your statement for the actual minimum formula — 1% plus interest, or a percentage with a floor — before assuming the minimum reduces the balance.",
        "Stop new charges on the card while paying it down — new purchases usually accrue interest immediately when a balance is carried.",
        "Compare a balance transfer on total cost: the fee against the interest you would pay at the current APR over the same period.",
        "Call the issuer and ask for a lower APR; it is a request, not a guarantee, and it costs a phone call.",
      ],
    },
    {
      h2: "What the statement tells you, and what it hides",
      paras: [
        "The statement shows the balance, the minimum payment and the interest charged in the cycle. It does not show the payoff date — because a minimum defined as a percentage has no payoff date, and a minimum below the interest has none at all. The most useful thing you can compute is the fixed payment that clears the balance inside a term you choose, then set it up as a standing payment.",
        "The second hidden number is the grace period. When you carry a balance, new purchases usually start accruing interest from the transaction date rather than the statement date, so spending on the card while carrying a balance costs more than the headline APR suggests.",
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
      a: `It depends on the minimum formula. With a real issuer minimum of about 1% of principal plus the month's interest, $5,000 at 24% APR takes ${fixed[0].r.months} months and costs ${usd(issuer24[0].r.interest)} of interest; $10,000 takes ${issuer24[1].r.months} months and $20,000 takes ${issuer24[2].r.months}. A flat 2% payment at 24% or above never pays it off at all: the payment equals or is below the interest, so the balance does not fall.`,
    },
    {
      q: "Is a 2% minimum payment enough to reduce my balance?",
      a: "Not at 24% APR or above. At 24% the monthly interest rate is exactly 2.00%, so a 2% payment covers the interest and nothing else. At 24.99% the monthly rate is 2.08%, so a 2% payment is below the interest and the balance grows — negative amortization. Check your statement's minimum formula: issuers normally charge about 1% of principal plus the interest, which does reduce the balance.",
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
      a: `Pick a fixed amount rather than the minimum — something that clears the balance in a term you choose — and automate it for the due date. At 24% APR, $250 a month clears $5,000 in ${fixed[0].r.months} months; the issuer minimum takes ${issuer24[0].r.months} and a flat 2% never clears it. Use the credit card payoff calculator to find the fixed payment for your own balance and target date.`,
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
      note: "the actual minimum payment formula and interest terms each issuer uses",
      gov: true,
    },
    {
      label: "CFPB — What is a minimum payment?",
      href: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-minimum-payment-en-1361/",
      note: "how issuers set the minimum and why paying it costs more",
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
