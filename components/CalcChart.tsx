"use client";

import { useMemo, useState } from "react";
import {
  hysaCompare,
  compareDebtStrategies,
  rothVs401k,
  EXAMPLE_DEBTS,
  monthlyPayment,
  yearlyAmortization,
  paycheckBreakdown,
  retirement401k,
  compoundInterest,
} from "../lib/calc";
import type { DebtItem, Filing } from "../lib/calc";

type Series = { name: string; color: string; points: number[] };

function money(n: number) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

function compact(n: number) {
  if (Math.abs(n) >= 1_000_000) return "$" + (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + "M";
  if (Math.abs(n) >= 1_000) return "$" + Math.round(n / 1_000) + "k";
  return "$" + Math.round(n);
}

/** Responsive SVG line chart (no external library, tabular numbers, gridlines + y-axis labels). */
function LineChart({ series, aria, caption }: { series: Series[]; aria: string; caption?: string }) {
  const W = 640;
  const H = 260;
  const PAD_L = 58;
  const PAD_R = 14;
  const PAD_T = 14;
  const PAD_B = 26;
  const maxLen = Math.max(1, ...series.map((s) => s.points.length));
  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const x = (i: number) => PAD_L + (i / Math.max(1, maxLen - 1)) * (W - PAD_L - PAD_R);
  const y = (v: number) => H - PAD_B - (v / max) * (H - PAD_T - PAD_B);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);

  return (
    <div className="chart-card">
      <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} preserveAspectRatio="none">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD_L} y1={y(t)} x2={W - PAD_R} y2={y(t)} stroke="#E2E8F0" strokeWidth="1" />
            <text x={PAD_L - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#94A3B8">
              {compact(t)}
            </text>
          </g>
        ))}
        <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} stroke="#CBD5E1" strokeWidth="1" />
        {series.map((s) => (
          <polyline
            key={s.name}
            fill="none"
            stroke={s.color}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={s.points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
          />
        ))}
      </svg>
      <div className="chart-legend">
        {series.map((s) => (
          <span key={s.name}>
            <span className="swatch" style={{ background: s.color }} />
            {s.name} — end value <strong>{money(s.points[s.points.length - 1] ?? 0)}</strong>
          </span>
        ))}
      </div>
      {caption && <p className="chart-cap">{caption}</p>}
    </div>
  );
}

/** Horizontal stacked bar for a paycheck: net + each withholding line. */
function PaycheckBar({
  net, federal, fica, state,
}: { net: number; federal: number; fica: number; state: number }) {
  const parts = [
    { label: "Take-home pay", value: net, color: "#10B981" },
    { label: "Federal income tax", value: federal, color: "#475569" },
    { label: "Social Security + Medicare", value: fica, color: "#64748B" },
    { label: "State tax", value: state, color: "#94A3B8" },
  ];
  const total = Math.max(1, parts.reduce((a, p) => a + p.value, 0));
  let offset = 0;
  return (
    <div className="chart-card">
      <svg className="chart-svg" viewBox="0 0 640 96" role="img" aria-label="Per-paycheck breakdown: take-home pay against federal tax, FICA and state tax">
        {parts.map((p) => {
          const w = (p.value / total) * 612;
          const x = 14 + offset;
          offset += w;
          return w > 0 ? <rect key={p.label} x={x} y={20} width={Math.max(1, w)} height={34} rx="4" fill={p.color} /> : null;
        })}
        <text x="14" y="76" fontSize="11" fill="#64748B">
          One paycheck — bars are proportional to dollars withheld
        </text>
      </svg>
      <div className="chart-legend">
        {parts.map((p) => (
          <span key={p.label}>
            <span className="swatch" style={{ background: p.color }} />
            {p.label} <strong>{money(p.value)}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

function yearsSeries(years: number, points: number): number[] {
  const n = Math.max(2, Math.min(40, Math.round(points)));
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(Math.round((years * i) / (n - 1)));
  return Array.from(new Set(out));
}

export default function CalcChart({ slug, values }: { slug: string; values: Record<string, number | string> }) {
  const [debts, setDebts] = useState<DebtItem[]>(() => EXAMPLE_DEBTS.map((d) => ({ ...d })));

  const hysa = useMemo(() => {
    if (slug !== "high-yield-savings-calculator") return null;
    return hysaCompare(
      Number(values.initial) || 0, Number(values.monthly) || 0,
      Number(values.apy) || 0, Number(values.avgApy) || 0, Number(values.years) || 5
    );
  }, [slug, values]);

  const debt = useMemo(() => {
    if (slug !== "debt-avalanche-vs-snowball") return null;
    return compareDebtStrategies(debts, Number(values.extra) || 0);
  }, [slug, values, debts]);

  const roth = useMemo(() => {
    if (slug !== "roth-ira-vs-401k-calculator") return null;
    return rothVs401k(
      Number(values.age) || 30, Number(values.retireAge) || 65, Number(values.contrib) || 0,
      Number(values.matchPct) || 0, Number(values.curRate) || 0, Number(values.retRate) || 0,
      Number(values.retPct) || 0
    );
  }, [slug, values]);

  const mortgage = useMemo(() => {
    if (slug !== "mortgage-calculator") return null;
    const amount = Number(values.amount) || 0;
    const downPct = Number(values.down) || 0;
    const rate = Number(values.rate) || 0;
    const years = Number(values.years) || 30;
    const extra = Number(values.extra) || 0;
    const principal = Math.max(0, amount - (amount * downPct) / 100);
    if (principal <= 0) return null;
    const payment = monthlyPayment(principal, rate, years * 12);
    const base = yearlyAmortization(principal, rate, payment, years * 12 + 12);
    if (base.length === 0) return null;
    const withExtra = extra > 0 ? yearlyAmortization(principal, rate, payment + extra, years * 12 + 12) : null;
    const pad = (rows: typeof base, len: number) => {
      const arr = rows.map((r) => r.balance);
      while (arr.length < len) arr.push(0);
      return arr;
    };
    const len = Math.max(base.length, withExtra ? withExtra.length : 0);
    return {
      scheduled: pad(base, len),
      withExtra: withExtra ? pad(withExtra, len) : null,
      totalInterest: base.reduce((a, r) => a + r.interest, 0),
      payment,
    };
  }, [slug, values]);

  const paycheck = useMemo(() => {
    if (slug !== "paycheck-calculator") return null;
    const salary = Number(values.salary) || 0;
    const state = String(values.state || "TX");
    const filing = (values.filing === "married" ? "married" : "single") as Filing;
    const periods = Number(values.periods) || 26;
    if (salary <= 0) return null;
    return paycheckBreakdown(salary, state, filing, periods);
  }, [slug, values]);

  const k401 = useMemo(() => {
    if (slug !== "401k-calculator") return null;
    const current = Number(values.current) || 0;
    const monthly = Number(values.monthly) || 0;
    const matchPct = Number(values.matchPct) || 0;
    const capPct = Number(values.capPct) || 0;
    const salary = Number(values.salary) || 0;
    const rate = Number(values.rate) || 0;
    const years = Math.max(1, Number(values.years) || 25);
    const xs = yearsSeries(years, 13);
    const withMatch = xs.map((y) => retirement401k(current, monthly, matchPct, capPct, salary, rate, y).balance);
    const noMatch = xs.map((y) => retirement401k(current, monthly, 0, 0, salary, rate, y).balance);
    return { withMatch, noMatch };
  }, [slug, values]);

  const compound = useMemo(() => {
    if (slug !== "compound-interest-calculator") return null;
    const principal = Number(values.principal) || 0;
    const rate = Number(values.rate) || 0;
    const years = Math.max(1, Number(values.years) || 20);
    const compounds = Number(values.compounds) || 12;
    const contribution = Number(values.contribution) || 0;
    const xs = yearsSeries(years, 13);
    const value = xs.map((y) => compoundInterest(principal, rate, y, compounds, contribution).futureValue);
    const contributed = xs.map((y) => principal + contribution * 12 * y);
    return { value, contributed };
  }, [slug, values]);

  if (hysa) {
    return (
      <LineChart
        aria="HYSA vs national average savings balance by year"
        caption="Projected balance by year, compounded monthly with your monthly contribution."
        series={[
          { name: "High-yield APY", color: "#10B981", points: hysa.hysaSeries },
          { name: "National average APY", color: "#94A3B8", points: hysa.bankSeries },
        ]}
      />
    );
  }

  if (debt) {
    const update = (i: number, k: keyof DebtItem, val: string | number) => {
      setDebts((prev) => prev.map((d, idx) => (idx === i ? { ...d, [k]: val } : d)));
    };
    return (
      <div>
        <div className="debt-editor chart-card">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Debt</th>
                <th style={{ textAlign: "right" }}>Balance</th>
                <th style={{ textAlign: "right" }}>APR %</th>
                <th style={{ textAlign: "right" }}>Min payment</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {debts.map((d, i) => (
                <tr key={i}>
                  <td>
                    <input value={d.name} onChange={(e) => update(i, "name", e.target.value)} aria-label="Debt name" />
                  </td>
                  <td>
                    <input type="number" value={d.balance} onChange={(e) => update(i, "balance", Number(e.target.value) || 0)} aria-label="Balance" />
                  </td>
                  <td>
                    <input type="number" step="0.01" value={d.apr} onChange={(e) => update(i, "apr", Number(e.target.value) || 0)} aria-label="APR" />
                  </td>
                  <td>
                    <input type="number" value={d.min} onChange={(e) => update(i, "min", Number(e.target.value) || 0)} aria-label="Minimum payment" />
                  </td>
                  <td>
                    <button type="button" onClick={() => setDebts((p) => p.filter((_, idx) => idx !== i))}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            type="button"
            style={{ marginTop: 10 }}
            onClick={() => setDebts((p) => [...p, { name: "New debt", balance: 2000, apr: 15, min: 50 }])}
          >
            Add debt
          </button>
        </div>

        <div className="grid" style={{ marginTop: 14 }}>
          <div className="card">
            <h3>Avalanche</h3>
            <div className="row"><span>Total interest</span><b>{money(debt.avalanche.totalInterest)}</b></div>
            <div className="row"><span>Payoff time</span><b>{debt.avalanche.months} months</b></div>
            <div className="row"><span>First cleared</span><b>{debt.avalanche.firstCleared ? `${debt.avalanche.firstCleared.name} (m${debt.avalanche.firstCleared.month})` : "—"}</b></div>
          </div>
          <div className="card">
            <h3>Snowball</h3>
            <div className="row"><span>Total interest</span><b>{money(debt.snowball.totalInterest)}</b></div>
            <div className="row"><span>Payoff time</span><b>{debt.snowball.months} months</b></div>
            <div className="row"><span>First cleared</span><b>{debt.snowball.firstCleared ? `${debt.snowball.firstCleared.name} (m${debt.snowball.firstCleared.month})` : "—"}</b></div>
          </div>
        </div>
        <p className="note">
          Avalanche saves {money(debt.interestSaved)} in interest{debt.monthsSaved > 0 ? ` and finishes ${debt.monthsSaved} months sooner` : ""} versus snowball on these debts.
        </p>
        <LineChart
          aria="Total remaining debt balance over time: avalanche vs snowball"
          series={[
            { name: "Avalanche", color: "#10B981", points: debt.avalanche.series },
            { name: "Snowball", color: "#94A3B8", points: debt.snowball.series },
          ]}
        />
      </div>
    );
  }

  if (roth) {
    return (
      <LineChart
        aria="Roth IRA vs traditional 401(k) after-tax balance by year"
        caption="After-tax balance by year — the 401(k) line is discounted by your expected retirement rate."
        series={[
          { name: "Roth IRA (after tax)", color: "#10B981", points: roth.rothSeries },
          { name: "401(k) after tax", color: "#94A3B8", points: roth.tradAfterTaxSeries },
        ]}
      />
    );
  }

  if (mortgage) {
    return (
      <LineChart
        aria="Mortgage loan balance by year, with and without an extra monthly payment"
        caption={
          mortgage.withExtra
            ? `Remaining loan balance by year. Scheduled payment ${money(mortgage.payment)} a month; total interest ${money(mortgage.totalInterest)}.`
            : `Remaining loan balance by year on a scheduled payment of ${money(mortgage.payment)} a month, total interest ${money(mortgage.totalInterest)}. Add an extra monthly payment to see the curve pull in.`
        }
        series={
          mortgage.withExtra
            ? [
                { name: "With extra payment", color: "#10B981", points: mortgage.withExtra },
                { name: "Scheduled payment", color: "#94A3B8", points: mortgage.scheduled },
              ]
            : [{ name: "Remaining balance", color: "#10B981", points: mortgage.scheduled }]
        }
      />
    );
  }

  if (paycheck) {
    return <PaycheckBar net={paycheck.net} federal={paycheck.federal} fica={paycheck.fica} state={paycheck.state} />;
  }

  if (k401) {
    return (
      <LineChart
        aria="401(k) projected balance by year, with and without the employer match"
        caption="Projected balance by year at your assumed return. The top line includes the employer match."
        series={[
          { name: "With employer match", color: "#10B981", points: k401.withMatch },
          { name: "Your contributions only", color: "#94A3B8", points: k401.noMatch },
        ]}
      />
    );
  }

  if (compound) {
    return (
      <LineChart
        aria="Compound interest growth: total balance against total contributions by year"
        caption="Total balance against the money you put in — the gap between the lines is interest earned."
        series={[
          { name: "Total balance", color: "#10B981", points: compound.value },
          { name: "Total contributions", color: "#94A3B8", points: compound.contributed },
        ]}
      />
    );
  }

  return null;
}
