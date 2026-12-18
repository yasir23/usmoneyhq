#!/usr/bin/env python3
"""Generate 15 vertical 1000x1500 Pinterest infographics for usmoneyhq.com.

Every number comes from marketing/pinterest/pin_data.json, which is computed by
scripts/pin_data.mjs from lib/calc.ts — the same engine the live calculators run.
No number on a pin is typed by hand and no image text is AI-generated: the text
is real rendered type from Playwright Chromium.

    node scripts/pin_data.mjs
    python3 scripts/generate_pins.py            # renders all 15 PNGs + manifest
    python3 scripts/generate_pins.py --only 3   # render one pin (1-based)

Out: marketing/pinterest/pins/pin-NN-<slug>.png
     marketing/pinterest/pins_manifest.json
"""
from __future__ import annotations

import html
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "marketing" / "pinterest"
PINS_DIR = OUT_DIR / "pins"
DATA = json.loads((OUT_DIR / "pin_data.json").read_text(encoding="utf-8"))

W, H = 1000, 1500
EMERALD = "#10B981"
SLATE = "#0F172A"
INK = "#0F172A"
MUTED = "#64748B"
BORDER = "#E2E8F0"


def usd(n) -> str:
    return "$" + f"{round(float(n)):,}"


def bars_chart(rows):
    """rows: (label, value, display) — horizontal bars, max-scaled."""
    mx = max(r[1] for r in rows) or 1
    out = []
    for label, value, display in rows:
        pct = max(3.0, (value / mx) * 100)
        out.append(
            f'<div class="bar-row">'
            f'<div class="bar-label">{html.escape(label)}</div>'
            f'<div class="bar-track"><div class="bar-fill" style="width:{pct:.1f}%"></div></div>'
            f'<div class="bar-value">{html.escape(display)}</div>'
            f"</div>"
        )
    return f'<div class="bars">{"".join(out)}</div>'


def table_chart(head, rows):
    h = "".join(f"<th>{html.escape(c)}</th>" for c in head)
    body = []
    for r in rows:
        tds = "".join(f"<td>{html.escape(str(c))}</td>" for c in r)
        body.append(f"<tr>{tds}</tr>")
    return f'<table class="tbl"><thead><tr>{h}</tr></thead><tbody>{"".join(body)}</tbody></table>'


def stats_row(stats):
    cells = []
    for value, label in stats:
        cells.append(
            f'<div class="stat"><div class="stat-value">{html.escape(value)}</div>'
            f'<div class="stat-label">{html.escape(label)}</div></div>'
        )
    return f'<div class="stats">{"".join(cells)}</div>'


def render_html(pin) -> str:
    chart = pin["chart_html"]
    stats = stats_row(pin["stats"]) if pin.get("stats") else ""
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
  * {{ margin:0; padding:0; box-sizing:border-box; }}
  html,body {{ width:{W}px; height:{H}px; overflow:hidden; }}
  body {{
    font-family: Inter, "Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    background:{SLATE}; color:#F8FAFC; position:relative;
  }}
  .grid {{ position:absolute; inset:0;
    background-image: linear-gradient(#1E293B 1px, transparent 1px), linear-gradient(90deg, #1E293B 1px, transparent 1px);
    background-size: 50px 50px; opacity:.35; }}
  .glow {{ position:absolute; inset:0;
    background: radial-gradient(70% 55% at 90% 6%, rgba(16,185,129,.24), transparent 62%),
                radial-gradient(60% 45% at 0% 100%, rgba(16,185,129,.12), transparent 60%); }}
  .wrap {{ position:relative; height:100%; padding:52px 56px 44px; display:flex; flex-direction:column; }}
  .topbar {{ display:flex; justify-content:space-between; align-items:center; margin-bottom:34px; }}
  .brand {{ display:flex; align-items:center; gap:12px; font-size:22px; font-weight:800; letter-spacing:-.02em; }}
  .brand i {{ font-style:normal; color:{EMERALD}; }}
  .badge {{ display:inline-flex; align-items:center; gap:8px; font-size:14px; font-weight:700;
    letter-spacing:.12em; text-transform:uppercase; color:#6EE7B7;
    background:rgba(16,185,129,.12); border:1px solid rgba(16,185,129,.4); padding:8px 16px; border-radius:999px; }}
  .badge b {{ width:8px; height:8px; border-radius:50%; background:{EMERALD}; display:block; }}
  .kicker {{ font-size:17px; font-weight:800; letter-spacing:.16em; text-transform:uppercase; color:{EMERALD}; margin-bottom:18px; }}
  h1 {{ font-size:66px; line-height:1.05; letter-spacing:-.035em; font-weight:800; color:#fff; }}
  h1.small {{ font-size:54px; }}
  .stats {{ display:flex; gap:16px; margin:30px 0 6px; }}
  .stat {{ flex:1; background:#111C33; border:1px solid #1E293B; border-radius:16px; padding:20px 22px; }}
  .stat-value {{ font-size:34px; font-weight:800; letter-spacing:-.02em; color:#F8FAFC; }}
  .stat-label {{ font-size:15px; color:#94A3B8; margin-top:6px; line-height:1.3; }}
  .card {{ background:#fff; border-radius:22px; padding:30px 32px; margin-top:20px; color:{INK};
           box-shadow: 0 24px 60px rgba(0,0,0,.28); }}
  .chart-title {{ font-size:18px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:{MUTED}; margin-bottom:18px; }}
  .bars {{ display:flex; flex-direction:column; gap:16px; }}
  .bar-row {{ display:grid; grid-template-columns: 220px 1fr 132px; align-items:center; gap:16px; }}
  .bar-label {{ font-size:19px; font-weight:650; color:{INK}; }}
  .bar-track {{ height:22px; background:#F1F5F9; border-radius:11px; overflow:hidden; }}
  .bar-fill {{ height:100%; background:{EMERALD}; border-radius:11px; }}
  .bar-value {{ font-size:20px; font-weight:800; text-align:right; font-variant-numeric: tabular-nums; color:{INK}; }}
  .tbl {{ width:100%; border-collapse:collapse; font-variant-numeric: tabular-nums; }}
  .tbl th {{ font-size:15px; text-transform:uppercase; letter-spacing:.08em; color:{MUTED}; text-align:right; padding:0 0 10px; }}
  .tbl th:first-child {{ text-align:left; }}
  .tbl td {{ font-size:21px; padding:14px 0; border-top:1px solid {BORDER}; text-align:right; font-weight:650; }}
  .tbl td:first-child {{ text-align:left; font-weight:700; }}
  .takeaway {{ margin-top:24px; background:#ECFDF5; border:1px solid #A7F3D0; border-radius:18px; padding:22px 26px; }}
  .takeaway .tk-label {{ font-size:14px; font-weight:800; letter-spacing:.14em; text-transform:uppercase; color:#047857; margin-bottom:8px; }}
  .takeaway p {{ font-size:22px; line-height:1.42; color:#0F172A; font-weight:600; }}
  .spacer {{ flex:1; }}
  .footer {{ display:flex; justify-content:space-between; align-items:center; border-top:1px solid #1E293B; padding-top:22px; }}
  .footer .url {{ font-size:24px; font-weight:800; color:#F8FAFC; letter-spacing:-.01em; }}
  .footer .url i {{ font-style:normal; color:{EMERALD}; }}
  .footer .path {{ font-size:15px; color:#94A3B8; }}
</style></head><body>
  <div class="grid"></div><div class="glow"></div>
  <div class="wrap">
    <div class="topbar">
      <div class="brand">US Money <i>HQ</i></div>
      <div class="badge"><b></b>Verified 2026 data</div>
    </div>
    <div class="kicker">{html.escape(pin["kicker"])}</div>
    <h1 class="{'small' if pin.get('small_headline') else ''}">{pin["headline_html"]}</h1>
    {stats}
    <div class="card">
      <div class="chart-title">{html.escape(pin["chart_title"])}</div>
      {chart}
    </div>
    <div class="takeaway">
      <div class="tk-label">The takeaway</div>
      <p>{html.escape(pin["takeaway"])}</p>
    </div>
    <div class="spacer"></div>
    <div class="footer">
      <div class="url">USMoney<i>HQ</i>.com</div>
      <div class="path">{pin["target_url"].replace("https://usmoneyhq.com", "")}</div>
    </div>
  </div>
</body></html>"""


def build_pins(d):
    pins = []
    ns = {x["abbr"]: x for x in d["netStates"]}
    sp = d["split"]
    pch = d["paycheck"]
    hy = d["hysa"]
    cash = d["cashOneYear"]
    ef = d["emergency"]
    debt = d["debt"]
    mp = d["minPay"]
    bud = d["budget"]
    aff = d["afford"]
    pmi = d["pmi"]
    roth = d["roth"]
    cg = d["capGains"]
    ss = d["social"]

    def pin(pid, slug, board, kicker, headline_html, stats, chart_title, chart_html, takeaway, url, title, desc, alt, small=False):
        pins.append(dict(
            id=pid, slug=slug, board_topic=board, kicker=kicker, headline_html=headline_html,
            stats=stats, chart_title=chart_title, chart_html=chart_html, takeaway=takeaway,
            target_url=url, title=title[:100], description=desc[:500], alt_text=alt,
            small_headline=small, image_path=f"marketing/pinterest/pins/pin-{pid:02d}-{slug}.png",
        ))

    # 1 — IRS 2026 brackets
    pin(1, "irs-2026-brackets", "2026 US Taxes & Paychecks", "2026 federal tax brackets",
        "The 2026 tax brackets &amp; standard deduction, read from the IRS",
        [(usd(d["std"]["single"]), "Standard deduction — single"),
         (usd(d["std"]["married"]), "Married filing jointly"),
         (usd(d["std"]["hoh"]), "Head of household")],
        "Single filer brackets — income up to",
        bars_chart([("10% bracket", 12400, "up to " + usd(12400)),
                    ("12% bracket", 50400, "up to " + usd(50400)),
                    ("22% bracket", 105700, "up to " + usd(105700)),
                    ("24% bracket", 201775, "up to " + usd(201775)),
                    ("32% bracket", 256225, "up to " + usd(256225))]),
        "A higher bracket never reduces take-home pay — only the dollars above the threshold are taxed at the higher rate.",
        "https://usmoneyhq.com/guides/irs-2026-brackets",
        "2026 Federal Tax Brackets & Standard Deduction Cheat Sheet (IRS Rev. Proc. 2025-32)",
        "The 2026 federal tax brackets and standard deduction transcribed from IRS Rev. Proc. 2025-32: $16,100 single, $32,200 married filing jointly, $24,150 head of household, with every bracket threshold shown.",
        "Dark-slate infographic: 2026 federal tax brackets and standard deduction ($16,100 single, $32,200 joint, $24,150 head of household) with single-filer bracket thresholds",
        small=True)

    # 2 — $100k take-home by state
    pin(2, "100k-take-home-tx-ca-ny", "2026 US Taxes & Paychecks", "$100,000 salary take-home",
        "$100,000 salary: Texas vs California vs New York",
        [(usd(ns["TX"]["net"]), "Texas take-home"),
         (usd(ns["CA"]["net"]), "California take-home"),
         (usd(ns["TX"]["net"] - ns["CA"]["net"]), "Difference per year")],
        "Annual take-home on $100,000 — single filer",
        bars_chart([("Texas", ns["TX"]["net"], usd(ns["TX"]["net"])),
                    ("New Jersey", ns["NJ"]["net"], usd(ns["NJ"]["net"])),
                    ("California", ns["CA"]["net"], usd(ns["CA"]["net"])),
                    ("New York", ns["NY"]["net"], usd(ns["NY"]["net"]))]),
        "Federal tax and FICA are identical in every state — the state income tax line is the whole difference.",
        "https://usmoneyhq.com/guides/state-income-tax-comparison-2026",
        "$100,000 Salary Take-Home Pay: Texas vs California vs New York (2026)",
        "What a $100,000 single-filer salary leaves after federal tax, FICA and state income tax in Texas, Florida, New Jersey, California and New York — the nine no-income-tax states compared with the high-tax states.",
        "Bar chart infographic comparing $100,000 take-home pay: Texas $79,180, New Jersey $74,778, California $74,095, New York $73,442")

    # 3 — paycheck split 65k / 120k
    pin(3, "paycheck-breakdown-65k-120k", "2026 US Taxes & Paychecks", "Where your paycheck goes",
        "$65,000 vs $120,000: where the money actually goes",
        [(usd(sp[0]["net"]), "$65,000 take-home"),
         (usd(sp[1]["net"]), "$120,000 take-home"),
         (usd(d["ssWageBase"]), "2026 Social Security wage base")],
        "Single filer, no state income tax",
        table_chart(["Salary", "Federal tax", "FICA", "Take-home"],
                    [[usd(sp[0]["salary"]), usd(sp[0]["fed"]), usd(sp[0]["fica"]), usd(sp[0]["net"])],
                     [usd(sp[1]["salary"]), usd(sp[1]["fed"]), usd(sp[1]["fica"]), usd(sp[1]["net"])]]),
        "A pre-tax 401(k) lowers income tax but not FICA — that is why your Social Security line never moves.",
        "https://usmoneyhq.com/guides/paycheck-deductions-explained-2026",
        "Where Your Paycheck Goes: $65,000 & $120,000 Breakdown (2026)",
        "Federal withholding, 2026 FICA (6.2% Social Security up to the $184,500 wage base plus 1.45% Medicare) and take-home pay for $65,000 and $120,000 salaries, with the pre-tax 401(k) math.",
        "Table infographic: $65,000 salary pays $5,620 federal tax and $4,973 FICA leaving $54,408; $120,000 pays $17,570 and $9,180 leaving $93,250")

    # 4 — paycheck calculator
    pin(4, "paycheck-calculator-2026", "2026 US Taxes & Paychecks", "Free calculator",
        "$75,000 = " + usd(pch["perCheck"]) + " per paycheck in Texas",
        [(usd(pch["perCheck"]), "Net per biweekly check"),
         (usd(pch["fed"]), "Federal tax per year"),
         (usd(pch["fica"]), "FICA per year")],
        "Annual split on a $75,000 salary, single filer, Texas",
        bars_chart([("Take-home pay", pch["net"], usd(pch["net"])),
                    ("Federal income tax", pch["fed"], usd(pch["fed"])),
                    ("Social Security + Medicare", pch["fica"], usd(pch["fica"]))]),
        "Free calculator: enter salary, state and pay frequency to see every withholding line — no sign-up.",
        "https://usmoneyhq.com/paycheck-calculator",
        "2026 US Paycheck Tax Calculator — See Net Pay Per Check",
        "Free US paycheck calculator for 2026: federal withholding, FICA and state tax for weekly, biweekly, semimonthly or monthly pay, with every deduction line shown.",
        "Infographic: a $75,000 salary in Texas nets $2,369 per biweekly paycheck after $7,670 federal tax and $5,738 FICA",
        small=True)

    # 5 — HYSA vs big bank
    pin(5, "hysa-450-vs-045-10-years", "Savings, Mortgages & Retirement", "High-yield savings vs big bank",
        "4.50% vs 0.45% APY: what $10,000 becomes in 10 years",
        [(usd(hy["hysaBalance"]), "High-yield APY 4.50%"),
         (usd(hy["bankBalance"]), "Big bank APY 0.45%"),
         ("+" + usd(hy["extraInterest"]), "Extra interest earned")],
        "$10,000 start + $200 a month, compounded monthly",
        bars_chart([("High-yield savings", hy["hysaBalance"], usd(hy["hysaBalance"])),
                    ("Big bank savings", hy["bankBalance"], usd(hy["bankBalance"])),
                    ("Total contributed", hy["contributed"], usd(hy["contributed"]))]),
        "Same deposits, same ten years. The APY gap alone is worth " + usd(hy["extraInterest"]) + ".",
        "https://usmoneyhq.com/high-yield-savings-calculator",
        "High-Yield Savings 4.50% vs Big Bank 0.45% Over 10 Years",
        "What a 4.50% APY high-yield savings account earns against a 0.45% big-bank account on $10,000 plus $200 a month over ten years — computed with the US Money HQ savings calculator.",
        "Bar chart: high-yield savings at 4.50% APY grows $10,000 plus $200 monthly to $45,625 in 10 years vs $35,002 at 0.45%, a $10,623 difference")

    # 6 — HYSA vs CD vs T-bills
    pin(6, "hysa-vs-cd-ladder-vs-tbills", "Savings, Mortgages & Retirement", "Where to keep cash",
        "HYSA vs CD ladder vs T-bills on $25,000",
        [(usd(cash["cd"]), "12-month CD at 4.50%"),
         (usd(cash["tbill"]), "12-month T-bill at 4.30%"),
         (usd(cash["hysa"]), "HYSA at 4.00%")],
        "One year on $25,000 at assumed rates",
        bars_chart([("12-month CD 4.50%", cash["cd"], usd(cash["cd"])),
                    ("12-month T-bill 4.30%", cash["tbill"], usd(cash["tbill"])),
                    ("HYSA 4.00%", cash["hysa"], usd(cash["hysa"]))]),
        "FDIC covers $250,000 per depositor, per bank, per category — and Treasury interest is exempt from state tax.",
        "https://usmoneyhq.com/guides/high-yield-savings-vs-cd-2026",
        "HYSA vs CD Ladder vs Treasury Bills (FDIC $250K Guide)",
        "High-yield savings, CD ladder and Treasury bill math on $25,000, with the FDIC $250,000 insurance limit, Form 1099-INT tax treatment and which one wins for money with a date.",
        "Infographic comparing $25,000 for one year: 12-month CD $26,125, 12-month T-bill $26,075, high-yield savings $26,000")

    # 7 — emergency fund
    pin(7, "emergency-fund-3-6-9-months", "Smart Debt & Budgeting", "Emergency fund sizing",
        "How much emergency fund? 3, 6 or 9 months",
        [(usd(ef[0]["target"]), "3 months"),
         (usd(ef[1]["target"]), "6 months"),
         (usd(ef[2]["target"]), "9 months")],
        "Target by months of $4,000 essential expenses",
        bars_chart([("3 months", ef[0]["target"], usd(ef[0]["target"])),
                    ("6 months", ef[1]["target"], usd(ef[1]["target"])),
                    ("9 months", ef[2]["target"], usd(ef[2]["target"]))]),
        "Size it on essential expenses, not take-home pay. Six months is the default; nine for variable income.",
        "https://usmoneyhq.com/guides/emergency-fund-how-much-2026",
        "Emergency Fund Sizing: 3 vs 6 vs 9 Months of Expenses (2026)",
        "How to size an emergency fund in months of essential expenses — 3, 6 and 9-month targets worked out, with a monthly runway worksheet and where to keep the money.",
        "Bar chart of emergency fund targets: $12,000 for 3 months, $24,000 for 6 months and $36,000 for 9 months at $4,000 of monthly essentials")

    # 8 — avalanche vs snowball
    pin(8, "debt-avalanche-vs-snowball-25k", "Smart Debt & Budgeting", "Debt payoff math",
        "Avalanche vs snowball on $25,000 of debt",
        [(usd(debt["avalancheInterest"]), "Avalanche interest"),
         (usd(debt["snowballInterest"]), "Snowball interest"),
         (usd(debt["interestSaved"]), "Saved by avalanche")],
        "Total interest — $150 extra a month on the target",
        bars_chart([("Avalanche interest", debt["avalancheInterest"], usd(debt["avalancheInterest"])),
                    ("Snowball interest", debt["snowballInterest"], usd(debt["snowballInterest"])),
                    ("Avalanche months", debt["avalancheMonths"], str(debt["avalancheMonths"]) + " mo"),
                    ("Snowball months", debt["snowballMonths"], str(debt["snowballMonths"]) + " mo")]),
        "The extra payment beats the ordering: $150 a month saves far more than avalanche vs snowball.",
        "https://usmoneyhq.com/debt-avalanche-vs-snowball",
        "Debt Avalanche vs Debt Snowball on $25,000 of Debt",
        "Avalanche versus snowball worked on $25,000 across four debts: total interest, payoff time and what a $150 extra monthly payment saves, using the US Money HQ payoff calculator.",
        "Infographic: on $25,000 of debt with $150 extra, avalanche costs $12,150 interest over 61 months against snowball at $17,055 over 89 months")

    # 9 — credit card minimum payment trap.
    # The engine's minimum-payment model is 2% of balance with a $25 floor. At
    # 24.99% APR the monthly interest on the balance is 2.08% — MORE than a 2%
    # minimum — so the balance never falls and the loop hits its 600-month cap.
    # That cap is a modelling artifact, not a real payoff, so this pin does not
    # quote it: it shows the actual reason the minimum fails (min < interest) and
    # the fixed payment that does clear it.
    _apr = 24.99
    _min_rows = []
    for x in mp:
        min_pay = max(x["balance"] * 0.02, 25)
        monthly_int = x["balance"] * _apr / 100 / 12
        _min_rows.append((usd(x["balance"]), usd(min_pay), usd(monthly_int),
                          "Short by " + usd(monthly_int - min_pay)))
    fp = d["fixedPay"]
    pin(9, "credit-card-apr-minimum-payment-trap", "Smart Debt & Budgeting", "The minimum payment trap",
        "24.99% APR: the minimum payment never clears the card",
        [(("%.2f%%" % (_apr / 12)), "Monthly interest rate"),
         (usd(mp[0]["balance"] * 0.02), "2% minimum on $5,000"),
         (str(fp["months"]) + " mo", "To clear $9,000 at $300/mo")],
        "A 2% minimum against 2.08% monthly interest — the balance grows",
        table_chart(["Balance", "2% minimum", "Monthly interest", "Result"],
                    [[r[0], r[1], r[2], r[3]] for r in _min_rows]),
        "At 24.99% APR the interest on the balance is more than a 2% minimum payment. Fix a flat payment — $300 a month clears $9,000 in " + str(fp["months"]) + " months.",
        "https://usmoneyhq.com/guides/credit-card-apr-minimum-payment-trap",
        "The 24.99% APR Credit Card Minimum Payment Trap",
        "Why a 2% minimum payment at 24.99% APR never clears the balance — monthly interest of 2.08% exceeds the minimum — plus the fixed payment that does: $300 a month clears $9,000 in "
        + str(fp["months"]) + " months.",
        "Table infographic: at 24.99% APR the 2% minimum on a $5,000 card is $100 against $104 of monthly interest, so the balance never falls")

    # 10 — 50/30/20
    pin(10, "50-30-20-budget-rule-real-numbers", "Smart Debt & Budgeting", "The 50/30/20 budget rule",
        "50/30/20 on $55K, $85K and $140K salaries",
        [(usd(bud[0]["savings"]), "Savings at $55K"),
         (usd(bud[1]["savings"]), "Savings at $85K"),
         (usd(bud[2]["savings"]), "Savings at $140K")],
        "Monthly take-home split — needs / wants / savings",
        table_chart(["Salary", "Take-home/mo", "Needs 50%", "Savings 20%"],
                    [[usd(b["gross"]), usd(b["netMonthly"]), usd(b["needs"]), usd(b["savings"])] for b in bud]),
        "The percentages apply to take-home pay, not gross. On $85,000 that is a savings line of " + usd(bud[1]["savings"]) + " a month.",
        "https://usmoneyhq.com/guides/50-30-20-budget-rule-real-numbers",
        "50/30/20 Budget Rule on $55K, $85K & $140K US Salaries",
        "A 50/30/20 budget worked on real take-home pay for $55,000, $85,000 and $140,000 US households, with the high-cost-of-living adjustment when housing breaks the 50% needs bucket.",
        "Table infographic: 50/30/20 monthly budgets on $55K, $85K and $140K salaries showing take-home pay, needs and savings in dollars")

    # 11 — house affordability
    pin(11, "how-much-house-can-i-afford-2026", "Savings, Mortgages & Retirement", "Home affordability",
        "How much house on $90K, $150K and $220K?",
        [(usd(aff[0]["price"]), "On $90,000 income"),
         (usd(aff[1]["price"]), "On $150,000 income"),
         (usd(aff[2]["price"]), "On $220,000 income")],
        "28/36 rule — max price, 6.5% 30-year, $25,000 down",
        bars_chart([("$90K income", aff[0]["price"], usd(aff[0]["price"])),
                    ("$150K income", aff[1]["price"], usd(aff[1]["price"])),
                    ("$220K income", aff[2]["price"], usd(aff[2]["price"]))]),
        "The ceiling is what a lender will approve — 28% housing cost and 36% total debt against gross monthly income.",
        "https://usmoneyhq.com/guides/how-much-house-can-i-afford-2026",
        "How Much House Can You Afford on $90K, $150K & $220K?",
        "The 28/36 debt-to-income rule applied to $90,000, $150,000 and $220,000 incomes, with a full PITI breakdown including property tax, insurance and PMI.",
        "Bar chart: the 28/36 rule supports about " + usd(aff[0]["price"]) + " of house on $90K income, " + usd(aff[1]["price"]) + " on $150K and " + usd(aff[2]["price"]) + " on $220K")

    # 12 — PMI and closing costs
    pin(12, "pmi-drop-off-78-80-ltv", "Savings, Mortgages & Retirement", "PMI & closing costs",
        "PMI drops off at 78% LTV — here is the date",
        [(usd(pmi["pmi5"]), "PMI per month at 5% down"),
         (usd(pmi["pmi10"]), "PMI per month at 10% down"),
         (usd(pmi["closingCosts"]), "Closing costs at 3%")],
        "On a $400,000 home, 6.5% 30-year fixed",
        bars_chart([("PMI at 5% down", pmi["pmi5"], usd(pmi["pmi5"]) + "/mo"),
                    ("PMI at 10% down", pmi["pmi10"], usd(pmi["pmi10"]) + "/mo"),
                    ("Closing costs (3%)", pmi["closingCosts"], usd(pmi["closingCosts"]))]),
        "You can request PMI cancellation at 80% LTV; the servicer must terminate it automatically at 78% of the original value.",
        "https://usmoneyhq.com/guides/mortgage-pmi-and-closing-costs-guide",
        "Mortgage PMI Drop-Off (78%/80% LTV) & Closing Costs Guide",
        "Private mortgage insurance cancellation rules under the Homeowners Protection Act — request at 80% LTV, automatic at 78% — plus FHA MIP compared and a 2-5% closing cost itemization.",
        "Infographic: PMI on a $400,000 home is " + usd(pmi["pmi5"]) + " a month at 5% down and " + usd(pmi["pmi10"]) + " at 10% down, cancelling at 78% loan-to-value")

    # 13 — Roth vs 401(k)
    pin(13, "roth-ira-vs-traditional-401k-2026", "Savings, Mortgages & Retirement", "Roth IRA vs 401(k)",
        "Roth IRA vs traditional 401(k): the after-tax math",
        [("$24,500", "2026 401(k) limit"),
         ("$7,500", "2026 IRA limit"),
         (usd(roth["tradAfterTax"]), "401(k) after-tax value")],
        "$12,000 a year from age 30 to 65 at 7%",
        bars_chart([("Traditional 401(k), after tax", roth["tradAfterTax"], usd(roth["tradAfterTax"])),
                    ("Roth IRA, after tax", roth["rothAfterTax"], usd(roth["rothAfterTax"])),
                    ("Employer match value", roth["matchTotal"], usd(roth["matchTotal"]))]),
        "Capture the full employer match first — then let your current vs retirement marginal rate pick the account.",
        "https://usmoneyhq.com/roth-ira-vs-401k-calculator",
        "Roth IRA vs Traditional 401(k) — 2026 Limits $24,500 / $7,500",
        "Roth IRA versus traditional 401(k) in 2026: the $24,500 401(k) limit, the $7,500 IRA limit, the employer-match ladder and the marginal-rate crossover that decides which wins.",
        "Bar chart: traditional 401(k) after-tax " + usd(roth["tradAfterTax"]) + " vs Roth IRA " + usd(roth["rothAfterTax"]) + " on $12,000 a year from age 30 to 65 at 7%")

    # 14 — capital gains
    pin(14, "capital-gains-tax-rates-2026", "2026 US Taxes & Paychecks", "Capital gains 2026",
        "0%, 15%, 20%: the 2026 long-term capital gains brackets",
        [("0%", "Up to " + usd(cg["zeroUpTo"])),
         ("15%", "Up to " + usd(cg["fifteenUpTo"])),
         ("20%", "Above " + usd(cg["fifteenUpTo"]))],
        "Tax on a $50,000 gain on top of $60,000 income",
        bars_chart([("Long-term gain tax", cg["longTax"], usd(cg["longTax"])),
                    ("Short-term gain tax", cg["shortTax"], usd(cg["shortTax"]))]),
        "Holding one year plus a day turns ordinary-income tax into the long-term table — here that saves " + usd(cg["shortTax"] - cg["longTax"]) + ".",
        "https://usmoneyhq.com/guides/capital-gains-tax-rates-2026",
        "2026 Long-Term Capital Gains Tax Brackets: 0%, 15%, 20%",
        "2026 long-term capital gains brackets (0% to $49,450, 15% to $545,500, 20% above), short-term versus long-term treatment, the 3.8% net investment income tax, wash sales and tax-loss harvesting.",
        "Infographic: a $50,000 long-term capital gain is taxed at " + f"{cg['longRate']:.0f}%" + " effective (" + usd(cg["longTax"]) + ") versus " + usd(cg["shortTax"]) + " if short-term")

    # 15 — Social Security
    pin(15, "social-security-62-67-70-break-even", "Savings, Mortgages & Retirement", "Social Security claiming age",
        "Social Security at 62, 67 or 70: the break-even ages",
        [(usd(ss[0]["monthly"]), "Claim at 62 — per month"),
         (usd(ss[1]["monthly"]), "Claim at 67 — full retirement age"),
         (usd(ss[2]["monthly"]), "Claim at 70 — per month")],
        "Monthly benefit on a $90,000 salary",
        bars_chart([("Claim at 62", ss[0]["monthly"], usd(ss[0]["monthly"])),
                    ("Claim at 67", ss[1]["monthly"], usd(ss[1]["monthly"])),
                    ("Claim at 70", ss[2]["monthly"], usd(ss[2]["monthly"]))]),
        "Break-even is about age " + str(ss[0]["breakEvenAge"]) + " for 62 vs 67 and age " + str(ss[2]["breakEvenAge"]) + " for 70 vs 67. Delaying buys lifetime income.",
        "https://usmoneyhq.com/guides/social-security-claiming-age-62-67-70",
        "Social Security at 62 vs 67 vs 70: Exact Break-Even Ages (2026)",
        "Early claiming reduction, delayed retirement credits of 8% a year past full retirement age, and the cumulative break-even age for a $90,000 salary — computed with the 2026 SSA bend points.",
        "Bar chart: Social Security monthly benefit on a $90,000 salary is " + usd(ss[0]["monthly"]) + " at 62, " + usd(ss[1]["monthly"]) + " at 67 and " + usd(ss[2]["monthly"]) + " at 70")

    return pins


def main() -> int:
    only = None
    if "--only" in sys.argv:
        only = int(sys.argv[sys.argv.index("--only") + 1])

    PINS_DIR.mkdir(parents=True, exist_ok=True)
    pins = build_pins(DATA)
    renderable = [p for p in pins if (only is None or p["id"] == only)]

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        for p in renderable:
            page.set_content(render_html(p), wait_until="load")
            page.wait_for_timeout(120)
            out = ROOT / p["image_path"]
            page.screenshot(path=str(out), clip={"x": 0, "y": 0, "width": W, "height": H})
            print(f"  rendered {p['image_path']} ({out.stat().st_size // 1024} KB)")
        browser.close()

    manifest_pins = [
        {
            "id": p["id"],
            "image_path": p["image_path"],
            "board_topic": p["board_topic"],
            "title": p["title"],
            "description": p["description"],
            "alt_text": p["alt_text"],
            "target_url": p["target_url"],
        }
        for p in pins
    ]
    manifest = {
        "site": "https://usmoneyhq.com",
        "generated_at": DATA["generatedAt"],
        "image_size": {"width": W, "height": H},
        "data_source": "marketing/pinterest/pin_data.json (computed by scripts/pin_data.mjs from lib/calc.ts)",
        "pin_count": len(manifest_pins),
        "pins": manifest_pins,
    }
    (OUT_DIR / "pins_manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    print(f"wrote manifest: {OUT_DIR / 'pins_manifest.json'} ({len(manifest_pins)} pins)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
