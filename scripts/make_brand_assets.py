#!/usr/bin/env python3
"""Generate the branded 1200x630 OpenGraph card and the PNG favicon set.

Rendered with the already-installed Playwright Chromium so the type is real
rendered type (no blurry AI text, no stock photo). Deterministic: same input
HTML in, same PNG out.

Run:  python3 scripts/make_brand_assets.py
Out:  public/og.png (1200x630), public/favicon-32x32.png, public/favicon-48x48.png,
      public/apple-touch-icon.png (180x180)
"""
import pathlib
import re

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

OG_HTML = """<!doctype html>
<html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body {
    width:1200px; height:630px; overflow:hidden;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background:#0F172A; color:#F8FAFC; position:relative;
  }
  .glow { position:absolute; inset:0;
    background: radial-gradient(60% 90% at 88% 6%, rgba(16,185,129,.28), transparent 62%),
                radial-gradient(50% 80% at 0% 100%, rgba(16,185,129,.14), transparent 60%); }
  .wrap { position:relative; padding:64px 72px; height:100%; display:flex; flex-direction:column; justify-content:space-between; }
  .brand { display:flex; align-items:center; gap:18px; }
  .badge { width:64px; height:64px; border-radius:16px; background:#0F172A; border:1px solid #1E293B; }
  .brand span { font-size:30px; font-weight:800; letter-spacing:-.02em; }
  .brand span i { color:#10B981; font-style:normal; }
  .pill { display:inline-flex; align-items:center; gap:10px; align-self:flex-start;
    background:rgba(16,185,129,.12); border:1px solid rgba(16,185,129,.4); color:#6EE7B7;
    font-size:19px; font-weight:700; letter-spacing:.14em; text-transform:uppercase;
    padding:10px 20px; border-radius:999px; margin-top:36px; }
  .pill b { width:10px; height:10px; border-radius:50%; background:#10B981; display:block; }
  h1 { font-size:74px; line-height:1.03; letter-spacing:-.035em; font-weight:800; margin-top:20px; max-width:900px; }
  h1 em { font-style:normal; color:#10B981; }
  p.sub { margin-top:22px; font-size:26px; line-height:1.45; color:#CBD5E1; max-width:860px; }
  .strip { display:flex; gap:36px; padding-top:22px; border-top:1px solid #1E293B; color:#94A3B8; font-size:21px; }
  .strip b { color:#E2E8F0; font-weight:650; }
  .bars { position:absolute; right:70px; bottom:120px; display:flex; align-items:flex-end; gap:16px; opacity:.9; }
  .bars i { display:block; width:26px; border-radius:6px 6px 0 0; background:#1E293B; }
</style></head><body>
  <div class="glow"></div>
  <div class="bars">
    <i style="height:64px"></i><i style="height:104px;background:#334155"></i>
    <i style="height:150px;background:#475569"></i><i style="height:206px;background:#059669"></i>
    <i style="height:264px;background:#10B981"></i>
  </div>
  <div class="wrap">
    <div>
      <div class="brand">
        <svg class="badge" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0F172A"/><rect x="0" y="0" width="64" height="6" rx="3" fill="#10B981"/><rect x="12" y="38" width="9" height="14" rx="2" fill="#334155"/><rect x="27" y="29" width="9" height="23" rx="2" fill="#64748B"/><rect x="42" y="17" width="9" height="35" rx="2" fill="#10B981"/><path d="M13 27 L29 21 L40 24 L51 12" fill="none" stroke="#10B981" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/></svg>
        <span>US Money <i>HQ</i></span>
      </div>
      <div class="pill"><b></b> Verified 2026 IRS · Fed · CFPB data</div>
      <h1>Know what your <em>money</em> actually does.</h1>
      <p class="sub">Free US calculators for take-home pay, tax, mortgages, debt payoff and retirement — every formula and source shown beside the number.</p>
    </div>
    <div class="strip">
      <span><b>105</b> calculators</span>
      <span><b>50</b> states</span>
      <span>No account · nothing stored</span>
    </div>
  </div>
</body></html>"""


def main() -> None:
    svg = (PUBLIC / "favicon.svg").read_text(encoding="utf-8")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page.set_content(OG_HTML, wait_until="load")
        page.screenshot(path=str(PUBLIC / "og.png"))
        print("wrote og.png")

        for name, size in (
            ("favicon-32x32.png", 32),
            ("favicon-48x48.png", 48),
            ("apple-touch-icon.png", 180),
        ):
            page2 = browser.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
            html = (
                "<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent}"
                f"svg{{display:block;width:{size}px;height:{size}px}}</style></head><body>{svg}</body></html>"
            )
            page2.set_content(html, wait_until="load")
            page2.screenshot(path=str(PUBLIC / name), omit_background=True)
            page2.close()
            print("wrote", name)
        browser.close()


if __name__ == "__main__":
    main()
