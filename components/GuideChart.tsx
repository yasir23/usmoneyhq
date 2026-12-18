import React from "react";

/**
 * Guide charts — hand-built inline SVG, no chart library, no external image.
 *
 * Every figure is passed in from the page, which computes it from lib/calc.ts at
 * build time, so a chart cannot disagree with the table beside it. The <svg>
 * carries explicit width/height (760x340) so the browser reserves the box before
 * paint (zero layout shift), and CSS scales it down inside a 390px viewport.
 */

export type BarDatum = { label: string; value: number; color?: string; display?: string };
export type LineSeries = { name: string; color: string; points: number[]; display?: string };

export type ChartSpec =
  | {
      kind: "bar";
      title: string;
      alt: string;
      unit?: string;
      bars: BarDatum[];
      caption?: string;
    }
  | {
      kind: "line";
      title: string;
      alt: string;
      unit?: string;
      series: LineSeries[];
      xLabels?: string[];
      caption?: string;
    };

const W = 760;
const H = 340;
const PAD_L = 62;
const PAD_R = 18;
const PAD_T = 30;
const PAD_B = 58;

const EMERALD = "#10B981";
const SLATE = "#64748B";
const SLATE_LIGHT = "#94A3B8";
const INK = "#0F172A";
const GRID = "#E2E8F0";

function fmtMoney(n: number) {
  if (Math.abs(n) >= 1_000_000) return "$" + (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + "M";
  if (Math.abs(n) >= 1_000) return "$" + Math.round(n).toLocaleString("en-US");
  return "$" + Math.round(n).toLocaleString("en-US");
}

function shorten(s: string, max = 16) {
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

function BarChart({ spec }: { spec: Extract<ChartSpec, { kind: "bar" }> }) {
  const bars = spec.bars;
  const max = Math.max(1, ...bars.map((b) => b.value));
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const slot = plotW / Math.max(1, bars.length);
  const barW = Math.min(96, slot * 0.58);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);

  return (
    <figure className="chart-card guide-chart" style={{ margin: "26px 0" }}>
      <div className="chart-title">{spec.title}</div>
      <svg
        className="chart-svg"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={spec.alt}
      >
        {ticks.map((t) => {
          const y = PAD_T + plotH - (t / max) * plotH;
          return (
            <g key={t}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke={GRID} strokeWidth="1" />
              <text x={PAD_L - 10} y={y + 4} textAnchor="end" fontSize="11" fill={SLATE_LIGHT}>
                {spec.unit === "%" ? t.toFixed(0) + "%" : fmtMoney(t)}
              </text>
            </g>
          );
        })}
        {bars.map((b, i) => {
          const h = Math.max(2, (b.value / max) * plotH);
          const x = PAD_L + i * slot + (slot - barW) / 2;
          const y = PAD_T + plotH - h;
          return (
            <g key={b.label + i}>
              <rect x={x} y={y} width={barW} height={h} rx="5" fill={b.color || (i % 2 === 0 ? EMERALD : SLATE)} />
              <text x={x + barW / 2} y={y - 8} textAnchor="middle" fontSize="12" fontWeight="650" fill={INK}>
                {b.display || (spec.unit === "%" ? b.value.toFixed(1) + "%" : fmtMoney(b.value))}
              </text>
              <text
                x={x + barW / 2}
                y={H - PAD_B + 20}
                textAnchor="middle"
                fontSize="11.5"
                fill={SLATE}
              >
                {shorten(b.label, Math.max(10, Math.floor(slot / 7)))}
              </text>
            </g>
          );
        })}
        <line x1={PAD_L} y1={PAD_T + plotH} x2={W - PAD_R} y2={PAD_T + plotH} stroke="#CBD5E1" strokeWidth="1" />
      </svg>
      {spec.caption && <figcaption className="chart-cap">{spec.caption}</figcaption>}
    </figure>
  );
}

function LineChart({ spec }: { spec: Extract<ChartSpec, { kind: "line" }> }) {
  const maxLen = Math.max(1, ...spec.series.map((s) => s.points.length));
  const max = Math.max(1, ...spec.series.flatMap((s) => s.points));
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const x = (i: number) => PAD_L + (i / Math.max(1, maxLen - 1)) * plotW;
  const y = (v: number) => PAD_T + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);

  return (
    <figure className="chart-card guide-chart" style={{ margin: "26px 0" }}>
      <div className="chart-title">{spec.title}</div>
      <svg
        className="chart-svg"
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={spec.alt}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD_L} y1={y(t)} x2={W - PAD_R} y2={y(t)} stroke={GRID} strokeWidth="1" />
            <text x={PAD_L - 10} y={y(t) + 4} textAnchor="end" fontSize="11" fill={SLATE_LIGHT}>
              {spec.unit === "%" ? t.toFixed(0) + "%" : fmtMoney(t)}
            </text>
          </g>
        ))}
        <line x1={PAD_L} y1={PAD_T + plotH} x2={W - PAD_R} y2={PAD_T + plotH} stroke="#CBD5E1" strokeWidth="1" />
        {spec.series.map((s) => (
          <g key={s.name}>
            <polyline
              fill="none"
              stroke={s.color}
              strokeWidth="2.8"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={s.points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}
            />
            <circle
              cx={x(s.points.length - 1)}
              cy={y(s.points[s.points.length - 1])}
              r="4.5"
              fill={s.color}
            />
          </g>
        ))}
        {spec.xLabels &&
          spec.xLabels.map((lbl, i) => (
            <text key={lbl + i} x={x(i)} y={H - PAD_B + 22} textAnchor="middle" fontSize="11" fill={SLATE_LIGHT}>
              {lbl}
            </text>
          ))}
      </svg>
      <div className="chart-legend">
        {spec.series.map((s) => (
          <span key={s.name}>
            <span className="swatch" style={{ background: s.color }} />
            {s.name} <strong>{s.display || fmtMoney(s.points[s.points.length - 1])}</strong>
          </span>
        ))}
      </div>
      {spec.caption && <figcaption className="chart-cap">{spec.caption}</figcaption>}
    </figure>
  );
}

export default function GuideChart({ spec }: { spec: ChartSpec }) {
  return spec.kind === "bar" ? <BarChart spec={spec} /> : <LineChart spec={spec} />;
}

export const CHART_COLORS = { emerald: EMERALD, slate: SLATE, light: SLATE_LIGHT, ink: INK };
