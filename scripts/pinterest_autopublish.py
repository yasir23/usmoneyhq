#!/usr/bin/env python3
"""Safe, anti-spam Pinterest publisher for usmoneyhq.com.

Guardrails baked into code (not into a checklist):
  * MAX 2 pins per calendar day (UTC)  — hard ceiling, cannot be raised by a flag
  * 1 pin per run by default, --per-run can never exceed the daily cap
  * minimum 6 hours between any two pins
  * dedupe ledger (marketing/pinterest/published_ledger.json) — a pin id is
    never posted twice, whatever the board
  * DRY-RUN BY DEFAULT — nothing is posted unless --live is passed AND a valid
    Production Pinterest API v5 token is present AND a board id resolves

Usage:
    python3 scripts/pinterest_autopublish.py                 # dry-run: show today's plan
    python3 scripts/pinterest_autopublish.py --status        # ledger summary
    python3 scripts/pinterest_autopublish.py --live          # post 1 pin (if allowed)
    python3 scripts/pinterest_autopublish.py --live --per-run 2
    python3 scripts/pinterest_autopublish.py --check-token   # read-only API probe

Every guard is a pure function (`daily_count`, `can_publish`, `plan_next`) so the
unit tests in scripts/test_pinterest_autopublish.py can prove them without a token.
"""
from __future__ import annotations

import argparse
import base64
import datetime as dt
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
PINTEREST_DIR = ROOT / "marketing" / "pinterest"
PINS_DIR = PINTEREST_DIR / "pins"
MANIFEST = PINTEREST_DIR / "pins_manifest.json"
LEDGER = PINTEREST_DIR / "published_ledger.json"

API = "https://api.pinterest.com/v5"

MAX_PER_DAY = 2          # hard ceiling — not a flag
MIN_HOURS_BETWEEN = 6    # minimum gap between any two published pins
DEFAULT_PER_RUN = 1

# board_topic in the manifest -> Pinterest board name
BOARDS = {
    "2026 US Taxes & Paychecks": "2026 US Taxes & Paychecks",
    "Smart Debt & Budgeting": "Smart Debt & Budgeting",
    "Savings, Mortgages & Retirement": "Savings, Mortgages & Retirement",
}


# ────────────────────────────── state ──────────────────────────────
def load_env(path: str | None = None) -> dict:
    path = path or os.path.expanduser("~/.hermes/.env")
    out: dict[str, str] = {}
    if not os.path.exists(path):
        return out
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def load_ledger(path: pathlib.Path | str = LEDGER) -> dict:
    p = pathlib.Path(path)
    if not p.exists():
        return {"published": [], "boards": {}}
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return {"published": [], "boards": {}}
    data.setdefault("published", [])
    data.setdefault("boards", {})
    return data


def save_ledger(ledger: dict, path: pathlib.Path | str = LEDGER) -> None:
    p = pathlib.Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(ledger, indent=1), encoding="utf-8")


def load_manifest(path: pathlib.Path | str = MANIFEST) -> list[dict]:
    p = pathlib.Path(path)
    if not p.exists():
        return []
    return json.loads(p.read_text(encoding="utf-8")).get("pins", [])


# ────────────────────────────── guardrails (pure) ──────────────────────────────
def _parse(ts: str) -> dt.datetime:
    if ts.endswith("Z"):
        ts = ts[:-1] + "+00:00"
    d = dt.datetime.fromisoformat(ts)
    return d if d.tzinfo else d.replace(tzinfo=dt.timezone.utc)


def daily_count(ledger: dict, now: dt.datetime) -> int:
    """Pins published on `now`'s UTC calendar day."""
    day = now.astimezone(dt.timezone.utc).date()
    return sum(1 for e in ledger.get("published", []) if _parse(e["published_at"]).date() == day)


def hours_since_last(ledger: dict, now: dt.datetime) -> float | None:
    pins = ledger.get("published", [])
    if not pins:
        return None
    last = max(_parse(e["published_at"]) for e in pins)
    return (now - last).total_seconds() / 3600.0


def can_publish(ledger: dict, now: dt.datetime, pin_id: int) -> tuple[bool, str]:
    """All three guardrails in one place. Returns (allowed, reason)."""
    if any(int(e.get("pin_id", -1)) == int(pin_id) for e in ledger.get("published", [])):
        return False, f"duplicate: pin {pin_id} is already in the ledger"
    n = daily_count(ledger, now)
    if n >= MAX_PER_DAY:
        return False, f"daily_cap: {n} pins already published today (max {MAX_PER_DAY})"
    gap = hours_since_last(ledger, now)
    if gap is not None and gap < MIN_HOURS_BETWEEN:
        return False, f"spacing: {gap:.1f}h since the last pin (min {MIN_HOURS_BETWEEN}h)"
    return True, "ok"


def plan_next(manifest: list[dict], ledger: dict, now: dt.datetime, per_run: int = DEFAULT_PER_RUN) -> tuple[list[dict], list[str]]:
    """Return (pins_to_publish_now, notes). Never exceeds the daily cap."""
    notes: list[str] = []
    seen = {int(e.get("pin_id", -1)) for e in ledger.get("published", [])}
    remaining_today = max(0, MAX_PER_DAY - daily_count(ledger, now))
    if remaining_today == 0:
        return [], [f"daily_cap reached: {MAX_PER_DAY} pins published on {now.date()}"]
    gap = hours_since_last(ledger, now)
    if gap is not None and gap < MIN_HOURS_BETWEEN:
        return [], [f"spacing: only {gap:.1f}h since the last pin, waiting until {MIN_HOURS_BETWEEN}h"]
    take = min(max(1, per_run), remaining_today, MAX_PER_DAY)
    picked = []
    for p in manifest:
        if int(p["id"]) in seen:
            continue
        picked.append(p)
        if len(picked) >= take:
            break
    if not picked:
        notes.append("nothing left to publish — every pin in the manifest is in the ledger")
    return picked, notes


# ────────────────────────────── API ──────────────────────────────
def api(method: str, path: str, token: str, body: dict | None = None) -> tuple[int, dict | str]:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("Authorization", "Bearer " + token)
    req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read().decode("utf-8", "ignore")
            try:
                return r.status, json.loads(raw)
            except Exception:
                return r.status, raw
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", "ignore")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw[:400]
    except Exception as e:  # network
        return 0, str(e)[:200]


def check_token(token: str) -> tuple[bool, str]:
    """Read-only probe: is this a working Production token with write scope?"""
    code, body = api("GET", "/user_account", token)
    if code == 401:
        return False, "401 Authentication failed — token expired or invalid (regenerate at developers.pinterest.com)"
    if code != 200:
        return False, f"user_account returned {code}: {str(body)[:160]}"
    # write-scope probe: an empty pin body can never create anything; 403 = missing scope, 400 = scope present
    code2, body2 = api("POST", "/pins", token, {})
    if code2 == 403:
        return False, "token is valid but lacks pins:write (403 on the write probe)"
    return True, f"production token OK (user_account 200, pins:write probe {code2})"


def resolve_board(token: str, ledger: dict, board_name: str, dry_run: bool) -> str | None:
    """Use a cached board id, then an existing board by name, then create it."""
    if board_name in ledger.get("boards", {}):
        return ledger["boards"][board_name]
    code, body = api("GET", "/boards?page_size=100", token)
    if code == 200 and isinstance(body, dict):
        for b in body.get("items", []):
            if b.get("name") == board_name:
                ledger.setdefault("boards", {})[board_name] = b["id"]
                return b["id"]
    if dry_run:
        return f"<would-create:{board_name}>"
    code, body = api("POST", "/boards", token, {"name": board_name, "description": "US Money HQ — 2026 US tax, savings and debt math."})
    if code in (200, 201) and isinstance(body, dict) and body.get("id"):
        ledger.setdefault("boards", {})[board_name] = body["id"]
        return body["id"]
    print(f"  ! could not create board {board_name!r}: {code} {str(body)[:200]}")
    return None


def create_pin(token: str, board_id: str, pin: dict, image_b64: str) -> tuple[int, dict | str]:
    body = {
        "board_id": board_id,
        "title": pin["title"][:100],
        "description": pin["description"][:500],
        "alt_text": pin["alt_text"][:500],
        "link": pin["target_url"],
        "media_source": {"source_type": "image_base64", "content_type": "image/png", "data": image_b64},
    }
    return api("POST", "/pins", token, body)


# ────────────────────────────── CLI ──────────────────────────────
def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Anti-spam Pinterest publisher (dry-run by default)")
    ap.add_argument("--live", action="store_true", help="actually publish (requires a valid Production token)")
    ap.add_argument("--per-run", type=int, default=DEFAULT_PER_RUN)
    ap.add_argument("--status", action="store_true", help="print ledger summary and exit")
    ap.add_argument("--check-token", action="store_true", help="read-only API probe")
    args = ap.parse_args(argv)

    now = dt.datetime.now(dt.timezone.utc)
    manifest = load_manifest()
    ledger = load_ledger()

    if args.status:
        print(f"manifest pins: {len(manifest)} | published: {len(ledger['published'])} | today: {daily_count(ledger, now)}/{MAX_PER_DAY}")
        gap = hours_since_last(ledger, now)
        if gap is not None:
            print(f"hours since last pin: {gap:.1f} (min {MIN_HOURS_BETWEEN})")
        for e in ledger["published"][-5:]:
            print(f"  {e['published_at']}  pin {e['pin_id']}  board={e.get('board_name')}  {e.get('pin_url','')}")
        return 0

    env = load_env()
    token = env.get("PINTEREST_TOKEN", "")

    if args.check_token:
        if not token:
            print("no PINTEREST_TOKEN in ~/.hermes/.env")
            return 1
        ok, msg = check_token(token)
        print(("OK  " if ok else "FAIL ") + msg)
        return 0 if ok else 1

    picked, notes = plan_next(manifest, ledger, now, args.per_run)
    for n in notes:
        print("  note:", n)
    if not picked:
        print("nothing to publish this run.")
        return 0

    dry_run = not args.live
    if not dry_run:
        if not token:
            print("REFUSING --live: no PINTEREST_TOKEN in ~/.hermes/.env")
            return 1
        ok, msg = check_token(token)
        print("token:", msg)
        if not ok:
            print("REFUSING --live:", msg)
            return 1

    for pin in picked:
        board_name = BOARDS.get(pin["board_topic"], pin["board_topic"])
        allowed, reason = can_publish(ledger, now, pin["id"])
        if not allowed:
            print(f"  skip pin {pin['id']}: {reason}")
            continue
        img_path = ROOT / pin["image_path"]
        if not img_path.exists():
            print(f"  skip pin {pin['id']}: image missing ({pin['image_path']})")
            continue
        if dry_run:
            # dry-run makes NO API calls at all: cached board id or a placeholder
            board_id = ledger.get("boards", {}).get(board_name) or f"<board:{board_name}>"
        else:
            board_id = resolve_board(token, ledger, board_name, dry_run)
        if not board_id:
            continue
        if dry_run:
            print(f"  DRY-RUN would publish pin {pin['id']} -> board {board_name!r}"
                  f" | {pin['title'][:60]} | {pin['target_url']}")
            continue
        b64 = base64.b64encode(img_path.read_bytes()).decode()
        code, body = create_pin(token, board_id, pin, b64)
        if code in (200, 201) and isinstance(body, dict) and body.get("id"):
            ledger["published"].append({
                "pin_id": pin["id"], "board_id": board_id, "board_name": board_name,
                "published_at": now.isoformat().replace("+00:00", "Z"),
                "pin_url": f"https://www.pinterest.com/pin/{body['id']}/", "target_url": pin["target_url"],
            })
            save_ledger(ledger)
            print(f"  published pin {pin['id']} -> {body['id']}")
        else:
            print(f"  FAILED pin {pin['id']}: {code} {str(body)[:200]}")
            break  # stop the run on any API error rather than hammering the endpoint

    if dry_run:
        print("\nDRY-RUN complete — nothing was posted. Pass --live to publish (requires a validated Production token).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
