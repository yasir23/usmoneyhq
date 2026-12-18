#!/usr/bin/env python3
"""AdSense re-submission readiness check for usmoneyhq.com.

One command, read-only:
    python3 scripts/adsense_readiness_check.py            # full check
    python3 scripts/adsense_readiness_check.py --quick    # skip the 72-URL crawl

Checks
  1. every <loc> in the live sitemap returns 200 for Googlebot AND Mediapartners-Google
  2. ads.txt, robots.txt and the AdSense script tag are present live
  3. how many Pinterest pins are published (from the ledger)
  4. prints the DO-NOT-CLICK reminder for the AdSense "I confirm I have fixed the issues" button

Exit code: 0 if all gates pass, 1 otherwise (so it can be cron'd).
"""
from __future__ import annotations

import concurrent.futures as cf
import json
import pathlib
import re
import sys
import urllib.error
import urllib.request

BASE = "https://usmoneyhq.com"
ROOT = pathlib.Path(__file__).resolve().parent.parent
LEDGER = ROOT / "marketing" / "pinterest" / "published_ledger.json"
MANIFEST = ROOT / "marketing" / "pinterest" / "pins_manifest.json"

UA_GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
UA_MEDPARTS = "Mediapartners-Google"
UAS = {"Googlebot": UA_GOOGLEBOT, "Mediapartners-Google": UA_MEDPARTS}


def get(path: str, ua: str, timeout: int = 25):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": ua})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""
    except Exception as e:
        return 0, str(e).encode()


def check_urls(urls: list[str]) -> list[tuple[str, str, int]]:
    """Return (ua, url, status) for every url x ua."""
    out = []
    for ua_name, ua in UAS.items():
        for u in urls:
            code, _ = get(u.replace(BASE, ""), ua)
            out.append((ua_name, u, code))
    return out


def main() -> int:
    quick = "--quick" in sys.argv
    fails: list[str] = []

    print("=" * 68)
    print("US Money HQ — AdSense readiness check")
    print("=" * 68)

    # --- 1. sitemap
    code, sm = get("/sitemap.xml", UA_GOOGLEBOT)
    locs = re.findall(r"<loc>(.*?)</loc>", sm.decode("utf-8", "ignore")) if code == 200 else []
    print(f"\n[1] sitemap.xml: HTTP {code} · {len(locs)} <loc> entries")
    if code != 200 or not locs:
        fails.append("sitemap.xml not reachable or empty")
    blog = [u for u in locs if "/blog" in u]
    if blog:
        fails.append(f"{len(blog)} /blog URLs still in the sitemap")

    if locs and not quick:
        rows = check_urls(locs)
        bad = [(ua, u, c) for ua, u, c in rows if c != 200]
        print(f"    crawled {len(locs)} URLs x 2 UAs = {len(rows)} requests · non-200: {len(bad)}")
        for ua, u, c in bad[:12]:
            print(f"      FAIL {c} [{ua}] {u}")
        if bad:
            fails.append(f"{len(bad)} URLs not 200 for Googlebot/Mediapartners-Google")
    elif quick:
        print("    (--quick: URL crawl skipped)")

    # --- 2. ads.txt / robots.txt / AdSense script
    print("\n[2] crawl + ads plumbing")
    code_ads, ads = get("/ads.txt", UA_GOOGLEBOT)
    code_rob, rob = get("/robots.txt", UA_GOOGLEBOT)
    html_code, home = get("/", UA_GOOGLEBOT)
    home_s = home.decode("utf-8", "ignore")
    has_adsense_script = "adsbygoogle.js" in home_s
    has_adsense_meta = "google-adsense-account" in home_s
    has_robots_meta = "noindex" not in home_s
    print(f"    ads.txt: HTTP {code_ads} ({len(ads)} bytes) · google line: {b'google.com' in ads}")
    print(f"    robots.txt: HTTP {code_rob} ({len(rob)} bytes) · sitemap line: {b'Sitemap' in rob}")
    print(f"    homepage: HTTP {html_code} · adsbygoogle.js: {has_adsense_script} · adsense meta: {has_adsense_meta}")
    if code_ads != 200 or b"google.com" not in ads:
        fails.append("ads.txt missing or has no google seller line")
    if code_rob != 200 or b"Sitemap" not in rob:
        fails.append("robots.txt missing or has no Sitemap line")
    if not has_adsense_script:
        fails.append("AdSense loader script not found on the homepage")
    if not has_robots_meta:
        fails.append("homepage contains a noindex directive")

    # --- 3. Pinterest ledger
    print("\n[3] Pinterest distribution")
    ledger = json.loads(LEDGER.read_text(encoding="utf-8")) if LEDGER.exists() else {"published": []}
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {"pins": []}
    published = len(ledger.get("published", []))
    print(f"    pins generated: {len(manifest.get('pins', []))} · published: {published}")

    # --- 4. the reminder
    print("\n[4] BEFORE YOU CLICK 'I confirm I have fixed the issues' IN ADSENSE")
    print("    - Google Search Console must show >= 30 indexed pages for usmoneyhq.com")
    print("    - Impressions must be steady for at least 7 days after indexing (not a single spike)")
    print("    - Only then re-request review; a premature re-request restarts the wait")
    print("    - If Search Console shows fewer than 30 indexed pages, submit the sitemap again and wait.")
    print("    - AdSense needs a real ad unit or Auto Ads ON: lib/ads.ts AD_UNITS is currently empty,")
    print("      so approval with no unit configured produces impressions of zero.")

    print("\n" + "=" * 68)
    if fails:
        print("READINESS: NOT READY")
        for f in fails:
            print("  -", f)
        return 1
    print("READINESS: all automated gates pass (sitemap, URLs, ads.txt, robots.txt, AdSense tag)")
    print("Human gate still open: Search Console indexed >= 30 pages + steady impressions.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
