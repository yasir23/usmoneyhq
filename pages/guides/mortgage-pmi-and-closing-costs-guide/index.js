import GuideDoc from "../../../components/GuideDoc";
import { pmiCalculator, closingCosts, monthlyPayment } from "../../../lib/calc";

const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const PRICE = 400000;
const RATE = 6.5;

const d5 = pmiCalculator(PRICE, 5, RATE, 30);
const d10 = pmiCalculator(PRICE, 10, RATE, 30);
const d15 = pmiCalculator(PRICE, 15, RATE, 30);
const cc3 = closingCosts(PRICE, 3);
const loan10 = PRICE * 0.9;
const pi10 = monthlyPayment(loan10, RATE, 360);

const doc = {
  slug: "mortgage-pmi-and-closing-costs-guide",
  title: "PMI Cancellation and Closing Costs Explained (2026)",
  h1: "Mortgage PMI and closing costs: what you pay, and when it stops",
  description:
    "Private mortgage insurance rules under the Homeowners Protection Act — request cancellation at 80% LTV, automatic termination at 78% — FHA MIP compared, and a 2-5% closing cost itemization.",
  eyebrow: "Borrowing & housing · 2026",
  lede:
    "Two costs sit around a mortgage without being part of it: mortgage insurance, which you pay because the down payment was small, and closing costs, which you pay once at signing. Both are arithmetic, and both have rules that decide how long the first one lasts.",
  datePublished: "2026-12-18",
  art: {
    src: "/art/cat-guides.svg",
    alt: "Guide page illustration with an embedded data chart",
    width: 480,
    height: 240,
  },
  takeaways: [
    `On a $400,000 home, PMI at ${RATE}% is about ${usd(d5.pmiMonthly)} a month with 5% down, ${usd(d10.pmiMonthly)} with 10% and ${usd(d15.pmiMonthly)} with 15%.`,
    `With 10% down the modelled PMI runs ${d10.monthsUntilCancel || "—"} months and costs about ${usd(d10.totalPMI)} in total before it cancels.`,
    "Under the Homeowners Protection Act you can request PMI cancellation at 80% loan-to-value, and the servicer must terminate it automatically at 78% of the original value on the original schedule.",
    "FHA mortgage insurance is structured differently: an upfront premium plus an annual one, and with less than 10% down it generally lasts the life of the loan rather than cancelling at 80% LTV.",
    `Closing costs run roughly 2-5% of the price — about ${usd(cc3.costs)} on a $400,000 home at 3% — and are cash at signing, separate from the down payment.`,
  ],
  chart: {
    kind: "bar",
    title: "Monthly PMI by down payment on a $400,000 home (6.5%, 30-year)",
    alt: "Bar chart comparing monthly private mortgage insurance cost at 5, 10 and 15 percent down payments on a 400,000 dollar home",
    bars: [
      { label: "5% down", value: d5.pmiMonthly, color: "#475569" },
      { label: "10% down", value: d10.pmiMonthly, color: "#64748B" },
      { label: "15% down", value: d15.pmiMonthly, color: "#10B981" },
    ],
    caption:
      "PMI modelled at 0.5% of the loan a year, the engine's convention for a down payment below 20%. At 20% down the PMI line is zero and the premium disappears entirely.",
  },
  sections: [
    {
      h2: "What PMI is, and what it is not",
      paras: [
        "Private mortgage insurance protects the lender, not the borrower. When the loan is above 80% of the home's value the lender is exposed to a loss if the home is sold or foreclosed at a lower price, so it requires insurance on the portion above that line. The premium is paid by the borrower and the payout goes to the lender.",
        "It is usually collected monthly with the payment and escrowed like property tax. It is not the same as homeowners insurance, which covers the property, and it is not the FHA's mortgage insurance premium — that is a different program with different rules.",
      ],
    },
    {
      h2: "The cancellation rules: 80% request, 78% automatic",
      paras: [
        "The Homeowners Protection Act sets two dates for conventional loans. You may request cancellation in writing once the principal balance reaches 80% of the home's original value, provided you are current on payments and the loan meets the program's conditions. The servicer must then cancel it.",
        "Automatic termination happens later and does not need a request: the servicer must terminate PMI when the balance reaches 78% of the original value based on the amortization schedule, regardless of whether you ask. If the loan reaches the midpoint of its amortization period first, termination also happens there.",
        "The word 'original' matters. Appreciation does not shorten the schedule under these rules — a house that rises in value does not automatically retire the premium, though many lenders will accept an appraisal-based request. The reliable path is the amortization schedule, which is why the cancellation month can be computed in advance.",
      ],
    },
    {
      h2: "Worked: PMI cost by down payment",
      table: {
        head: ["Down payment", "Loan amount", "Monthly PMI", "Months to cancel", "Total PMI"],
        rows: [
          ["5%", usd(PRICE * 0.95), usd(d5.pmiMonthly), String(d5.monthsUntilCancel || "—"), usd(d5.totalPMI)],
          ["10%", usd(PRICE * 0.9), usd(d10.pmiMonthly), String(d10.monthsUntilCancel || "—"), usd(d10.totalPMI)],
          ["15%", usd(PRICE * 0.85), usd(d15.pmiMonthly), String(d15.monthsUntilCancel || "—"), usd(d15.totalPMI)],
          ["20%", usd(PRICE * 0.8), "$0", "n/a", "$0"],
        ],
        note:
          "PMI at 0.5% of the loan a year, 6.5% 30-year fixed, cancellation at 78% of original value on the amortization schedule. Actual premiums depend on the lender, credit score and loan-to-value band.",
      },
      paras: [
        `Doubling the down payment from 5% to 10% cuts the monthly premium from ${usd(d5.pmiMonthly)} to ${usd(d10.pmiMonthly)}, and total PMI from ${usd(d5.totalPMI)} to ${usd(d10.totalPMI)}. Reaching 20% removes it entirely — which is why the 20% threshold is the most-cited number in mortgage planning, and why a smaller down payment with PMI is a legitimate trade rather than a mistake.`,
        `On the 10% case, principal and interest is ${usd(pi10)} a month. Adding ${usd(d10.pmiMonthly)} of PMI is a ${((d10.pmiMonthly / pi10) * 100).toFixed(1)}% increase in the payment — not trivial, and it ends on a date you can predict.`,
      ],
    },
    {
      h2: "FHA MIP is a different animal",
      paras: [
        "FHA loans carry a mortgage insurance premium in two pieces: an upfront premium, usually financed into the loan, and an annual premium paid monthly. With a down payment below 10%, the monthly premium generally lasts for the life of the loan; with 10% or more down it typically runs for eleven years.",
        "That difference changes the sentence you read earlier. A conventional loan's PMI ends at 78-80% loan-to-value and can be cancelled earlier by request. An FHA loan with a small down payment does not follow the same cancellation path — the premium stays. If you plan to stay in the home for a long time and the down payment is small, the comparison between FHA and conventional should include the total premium over the whole term, not just the monthly payment.",
      ],
    },
    {
      h2: "Closing costs: the 2-5% you pay at signing",
      table: {
        head: ["Line", "Typical range", "Paid to"],
        rows: [
          ["Loan origination fee", "0.5-1.0% of the loan", "Lender"],
          ["Appraisal", "$400-$700 flat", "Appraiser"],
          ["Title search and lender title insurance", "Varies by state", "Title company"],
          ["Credit report and underwriting", "$50-$100 plus underwriting fee", "Lender"],
          ["Recording and transfer fees", "Varies by county and state", "Government"],
          ["Prepaid escrow deposit", "2-6 months of tax and insurance", "Escrow account"],
          ["Discount points (optional)", "1 point = 1% of the loan", "Lender"],
        ],
        note:
          "Ranges are conventions, not quotes — the Loan Estimate you receive within three business days of applying is the actual number, and it has to be compared line by line against another lender's.",
      },
      paras: [
        `At an assumed 3% of price, closing costs on a $400,000 home are ${usd(cc3.costs)} and the total cash needed at signing, down payment included on top, is above that. The 2-5% band reflects both the price of the house and the state — transfer taxes and title practices vary widely.`,
        "Two lines are negotiable and one is discretionary. The origination fee is set by the lender and should be compared across at least three Loan Estimates; the title and closing fees are set by the settlement agent and are sometimes shoppable; discount points are a choice — a fee now in exchange for a lower rate, worth it only if you keep the loan past the break-even month.",
      ],
    },
    {
      h2: "How to reduce both",
      bullets: [
        "Ask for cancellation in writing once you reach 80% loan-to-value — the servicer must evaluate the request.",
        "Track your scheduled 78% date yourself; the automatic termination point is a date, not an estimate.",
        "Get at least three Loan Estimates from competing lenders and compare every line, not just the rate.",
        "Treat points as a break-even calculation: cost divided by monthly saving equals the number of months to recoup.",
        "Ask whether a lender-paid closing cost credit (a slightly higher rate) is a better trade for how long you expect to hold the loan.",
      ],
    },
    {
      h2: "Why the payment changes in year two",
      paras: [
        "The principal and interest portion of a fixed-rate payment never changes. The escrow portion does — property tax assessments are revised, homeowners insurance renews at a new premium, and the servicer recalculates the monthly escrow amount once a year to cover the next twelve months of bills.",
        "An escrow analysis can produce a shortfall: if the tax or insurance bill came in higher than the amount collected, the servicer spreads the difference across the following year's payments and may ask for a lump sum to cover the gap. That is not a rate change and not an error — it is the escrow account being trued up, and it is why a mortgage payment can rise in a year when the loan terms never moved.",
        "Federal rules require the servicer to send an escrow account statement each year showing projected disbursements, the required balance and how the payment was computed. Read it once a year against the actual tax bill; a large shortfall is usually an assessment increase, and it is worth checking whether a homestead exemption or an appeal would reduce it.",
      ],
    },
  ],
  faq: [
    {
      q: "When can I cancel PMI?",
      a: "On a conventional loan you can request cancellation in writing when the balance reaches 80% of the home's original value, and the servicer must automatically terminate it at 78% based on the original amortization schedule. You also have to be current on payments and meet the loan's other conditions. FHA mortgage insurance follows different, generally longer, rules.",
    },
    {
      q: "How much are closing costs on a $400,000 home?",
      a: `At an assumed 3% of price, about ${usd(cc3.costs)}. Closing costs typically run 2-5% of the purchase price depending on the state, the lender's fees and the title and recording charges. The Loan Estimate you receive after applying is the binding document to compare line by line.`,
    },
    {
      q: "Is PMI worth avoiding by putting 20% down?",
      a: `It removes the premium entirely — ${usd(d10.pmiMonthly)} a month on a $400,000 home at 10% down. But if reaching 20% means draining cash below a reasonable emergency buffer or delaying the purchase for years, paying PMI for a defined number of months can be the better trade. Compare total PMI against the cost of waiting.`,
    },
  ],
  sources: [
    {
      label: "Consumer Financial Protection Bureau — Homeowners Protection Act of 1998",
      href: "https://www.consumerfinance.gov/rules-policy/regulations/1010/",
      note: "PMI cancellation at 80% LTV and automatic termination at 78%",
      gov: true,
    },
    {
      label: "CFPB — Mortgage servicing: your rights and responsibilities",
      href: "https://www.consumerfinance.gov/owning-a-home/mortgage-servicing/",
      note: "what a servicer must tell you about mortgage insurance",
      gov: true,
    },
    {
      label: "CFPB — Loan Estimate explainer",
      href: "https://www.consumerfinance.gov/owning-a-home/loan-estimate/",
      note: "the closing cost lines and what may change",
      gov: true,
    },
    {
      label: "HUD — FHA single family housing policy handbook",
      href: "https://www.hud.gov/program_offices/housing/sfh/handbook_4000-1",
      note: "FHA mortgage insurance premium structure and duration",
      gov: true,
    },
  ],
  related: [
    {
      href: "/closing-costs-calculator",
      label: "Closing Costs Calculator",
      why: "Estimate the 2-5% you will pay at the closing table on any price.",
    },
    {
      href: "/amortization-schedule-calculator",
      label: "Amortization Schedule Calculator",
      why: "See the month the balance crosses 80% and 78% of the original value.",
    },
  ],
};

export default function PmiClosingCostsGuide() {
  return <GuideDoc doc={doc} />;
}
