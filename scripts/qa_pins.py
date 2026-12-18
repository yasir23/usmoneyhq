#!/usr/bin/env python3
"""Asset QA for the 15 Pinterest pins: exact size, no vertical overflow, no clipped text."""
import json
import pathlib
import sys

import struct
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path("/Users/ambusiness/us-calc-tools")
sys.path.insert(0, str(ROOT / "scripts"))
import generate_pins as gp  # noqa: E402

pins = gp.build_pins(gp.DATA)
bad = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    page = b.new_page(viewport={"width": gp.W, "height": gp.H}, device_scale_factor=1)
    for p in pins:
        page.set_content(gp.render_html(p), wait_until="load")
        page.wait_for_timeout(60)
        m = page.evaluate("""() => {
          const de = document.documentElement;
          const over = [];
          document.querySelectorAll('*').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.right > window.innerWidth + 0.5 || r.bottom > window.innerHeight + 0.5) {
              over.push(el.className + ':' + Math.round(r.bottom));
            }
          });
          return {scrollH: de.scrollHeight, scrollW: de.scrollWidth, over: over.slice(0, 5)};
        }""")
        raw = (ROOT / p["image_path"]).read_bytes()[:24]
        size = struct.unpack(">II", raw[16:24])
        ok_size = size == (gp.W, gp.H)
        if not ok_size or m["scrollH"] > gp.H or m["scrollW"] > gp.W or m["over"]:
            bad.append((p["id"], size, m))
        print(f"pin-{p['id']:02d} size={size} scrollH={m['scrollH']} overflow_els={len(m['over'])}")
    b.close()

print("\npins checked:", len(pins), "problems:", len(bad))
for x in bad:
    print("  ", x)
sys.exit(1 if bad else 0)
