#!/usr/bin/env python3
"""Unit tests for the Pinterest anti-spam guardrails.

    python3 scripts/test_pinterest_autopublish.py

Proves: 2-per-day hard cap, 6-hour spacing, dedupe, dry-run safety, and that
--per-run can never exceed the daily cap. No token and no network needed.
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import pinterest_autopublish as pa  # noqa: E402

UTC = dt.timezone.utc
NOW = dt.datetime(2026, 12, 19, 12, 0, tzinfo=UTC)

MANIFEST = [
    {"id": i, "image_path": f"marketing/pinterest/pins/pin-{i:02d}-x.png", "board_topic": "Smart Debt & Budgeting",
     "title": f"Pin {i} title", "description": "desc", "alt_text": "alt", "target_url": f"https://usmoneyhq.com/g{i}"}
    for i in range(1, 16)
]


def ledger(*entries):
    return {"published": list(entries), "boards": {}}


def entry(pin_id, when):
    return {"pin_id": pin_id, "published_at": when.isoformat().replace("+00:00", "Z"),
            "board_id": "b1", "board_name": "Board"}


class GuardrailTests(unittest.TestCase):
    def test_daily_count_counts_only_today(self):
        led = ledger(entry(1, NOW - dt.timedelta(hours=10)), entry(2, NOW - dt.timedelta(days=1)))
        self.assertEqual(pa.daily_count(led, NOW), 1)
        self.assertEqual(pa.daily_count(ledger(), NOW), 0)

    def test_daily_cap_blocks_third_pin_of_the_day(self):
        today = NOW.date()
        led = ledger(
            entry(1, dt.datetime(today.year, today.month, today.day, 1, tzinfo=UTC)),
            entry(2, dt.datetime(today.year, today.month, today.day, 9, tzinfo=UTC)),
        )
        self.assertEqual(pa.daily_count(led, NOW), 2)
        ok, reason = pa.can_publish(led, NOW, 3)
        self.assertFalse(ok)
        self.assertIn("daily_cap", reason)

    def test_plan_never_exceeds_daily_cap_even_with_per_run_10(self):
        led = ledger(entry(1, NOW - dt.timedelta(hours=10)))  # published today, 10h ago
        picked, _ = pa.plan_next(MANIFEST, led, NOW, per_run=10)
        self.assertEqual(len(picked), 1, "one slot left today: 2 cap minus 1 already published")

    def test_plan_default_is_one_pin_per_run(self):
        picked, _ = pa.plan_next(MANIFEST, ledger(), NOW)
        self.assertEqual([p["id"] for p in picked], [1])

    def test_six_hour_spacing(self):
        led = ledger(entry(1, NOW - dt.timedelta(hours=2)))
        ok, reason = pa.can_publish(led, NOW, 2)
        self.assertFalse(ok)
        self.assertIn("spacing", reason)
        picked, notes = pa.plan_next(MANIFEST, led, NOW)
        self.assertEqual(picked, [])
        self.assertTrue(any("spacing" in n for n in notes))

    def test_spacing_allowed_after_six_hours(self):
        led = ledger(entry(1, NOW - dt.timedelta(hours=6, minutes=1)))
        ok, _ = pa.can_publish(led, NOW, 2)
        self.assertTrue(ok)

    def test_dedupe_blocks_the_same_pin_twice(self):
        led = ledger(entry(1, NOW - dt.timedelta(days=5)))
        ok, reason = pa.can_publish(led, NOW, 1)
        self.assertFalse(ok)
        self.assertIn("duplicate", reason)

    def test_plan_skips_already_published_pins(self):
        led = ledger(entry(1, NOW - dt.timedelta(days=5)))
        picked, _ = pa.plan_next(MANIFEST, led, NOW)
        self.assertEqual([p["id"] for p in picked], [2])

    def test_exhausted_manifest_publishes_nothing(self):
        led = ledger(*[entry(i, NOW - dt.timedelta(days=2, hours=i)) for i in range(1, 16)])
        picked, notes = pa.plan_next(MANIFEST, led, NOW)
        self.assertEqual(picked, [])
        self.assertTrue(any("nothing left" in n for n in notes))

    def test_dry_run_writes_nothing_and_makes_no_api_call(self):
        """--live absent == dry-run: ledger untouched, and no network call happens."""
        calls = []
        orig_api = pa.api
        pa.api = lambda *a, **k: calls.append(a) or (0, "network disabled in test")
        try:
            with tempfile.TemporaryDirectory() as td:
                tmp_ledger = pathlib.Path(td) / "ledger.json"
                pa.LEDGER = tmp_ledger
                rc = pa.main(["--per-run", "1"])
                self.assertEqual(rc, 0)
                self.assertFalse(tmp_ledger.exists(), "dry-run must not create or modify the ledger")
                self.assertEqual(calls, [], "dry-run must not touch the Pinterest API")
        finally:
            pa.api = orig_api

    def test_live_refuses_without_a_valid_token(self):
        with tempfile.TemporaryDirectory() as td:
            pa.LEDGER = pathlib.Path(td) / "ledger.json"
            orig_env, orig_api = pa.load_env, pa.api
            pa.load_env = lambda *a, **k: {}  # no token
            pa.api = lambda *a, **k: (401, {"message": "Authentication failed."})
            try:
                rc = pa.main(["--live", "--per-run", "1"])
                self.assertEqual(rc, 1, "--live must refuse when no valid token is present")
                self.assertFalse(pa.LEDGER.exists())
            finally:
                pa.load_env, pa.api = orig_env, orig_api

    def test_manifest_is_valid(self):
        m = pa.load_manifest()
        self.assertEqual(len(m), 15, "expected 15 pins in the manifest")
        for p in m:
            self.assertLessEqual(len(p["title"]), 100)
            self.assertLessEqual(len(p["description"]), 500)
            self.assertTrue(p["target_url"].startswith("https://usmoneyhq.com/"))
            self.assertNotIn("#", p["description"], "descriptions must not carry hashtags")


if __name__ == "__main__":
    unittest.main(verbosity=2)
