"use client";

import { useMemo, useState } from "react";
import { hysaCompare, compareDebtStrategies, rothVs401k, EXAMPLE_DEBTS } from "../lib/calc";
import type { DebtItem } from "../lib/calc";

type Series = { name: string; color: string; points: number[] };

function money(n: number) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

/** Responsive SVG line chart (no external library, tabular numbers). */
function LineChart({ series, aria }: { series: Series[]; aria: string }) {
  const W = 640;
  const H = 240;
  const PAD = 14;
  const maxLen = Math.max(1, ...series.map((s) => s.points.length));
  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const x = (i: number) => PAD + (i / Math.max(1, maxLen - 1)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - (v / max) * (H - 2 * PAD);

  return (
    <div className="chart-card" style={{ marginTop: 18 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={aria} style={{ width: "100%", height: "auto" }}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="#E2E8F0" strokeWidth="1" />
        {series.map((s) => (
          <polyline
            key={s.name}
            fill="none"
            stroke={s.color}
            strokeWidth="2.5"
            points={s.points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
          />
        ))}
      </svg>
      <div style={{ display: "flex", gap: 16, fontSize: 13, flexWrap: "wrap" }}>
        {series.map((s) => (
          <span key={s.name} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 10, height: 10, background: s.color, display: "inline-block", borderRadius: 2 }} />
            {s.name} — end value {money(s.points[s.points.length - 1] ?? 0)}
          </span>
        ))}
      </div>
    </div>
  );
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

  if (hysa) {
    return (
      <LineChart
        aria="HYSA vs national average savings balance by year"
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
      <div style={{ marginTop: 18 }}>
        <div className="debt-editor">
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
        series={[
          { name: "Roth IRA (after tax)", color: "#10B981", points: roth.rothSeries },
          { name: "401(k) after tax", color: "#94A3B8", points: roth.tradAfterTaxSeries },
        ]}
      />
    );
  }

  return null;
}
