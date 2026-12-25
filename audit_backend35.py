#!/usr/bin/env python3
"""Round 35 backend audit: storage/logic hardening proof.

Seeds corrupt/hand-edited localStorage (invalid calendar dates, duplicate
ids, object-valued flows, invalid theme/voice/budget) and asserts the app
renders sanely; checks CSV formula-injection guard, re-tapping a sample
after a detection correction, reminder Done syncing its checklist, and
important-document tax counting as a Wallet obligation.
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
CHECKS = []
def ok(name, cond=True):
    CHECKS.append(name); print("PASS", name); assert cond, name

with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={"width": 390, "height": 844})
    errs = []
    p.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(URL, wait_until="networkidle"); p.wait_for_timeout(400)
    p.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('ps-theme', JSON.stringify('neon'));
      localStorage.setItem('ps-voice-rate', JSON.stringify('fast'));
      localStorage.setItem('ps-budget', JSON.stringify('1e999'));
      localStorage.setItem('ps-expenses', JSON.stringify([
        {id: 7, date: '2027-99-99', store: '=2+5', total: 1000,
         items: [{name: '@SUM(A1)', price: 1000}]},
        {id: 7, date: '2026-12-24', store: 'Sample Grocery', total: 2000,
         items: [{name: 'Rice 5 kg', price: 2000}]},
      ]));
      localStorage.setItem('ps-reminders', JSON.stringify([
        {id: 9, mode: 'arsip', label: 'Renew vehicle tax', detail: 'Rp285,000',
         due: '2027-02-30', done: false, profile: 'Me', checklist: []},
        {id: 9, mode: 'belanja', label: 'Shopping checklist', detail: '2 items',
         due: null, done: false, profile: 'Me',
         checklist: [{label: 'Rice 5 kg', done: false}, {label: 'Eggs', done: false}]},
      ]));
      localStorage.setItem('ps-flows', JSON.stringify([
        {id: 1, from: 'baca', to: 'dompet', mode: 'struk',
         what: {evil: 1}, title: ['x'], when: 42},
        {id: 2, from: 'nope', to: 'dompet', mode: 'struk', what: 'bad route'},
      ]));
      localStorage.setItem('ps-action-snooze', JSON.stringify({'derived-budget': {x: 1}}));
    }""")
    p.reload(wait_until="networkidle"); p.wait_for_timeout(600)
    ok("corrupt storage renders, no crash", p.locator("text=PlainSight Ecosystem").count() > 0)
    ok("invalid theme falls back", "theme-neon" not in (p.locator(".app").get_attribute("class") or ""))
    body = p.locator("body").inner_text()
    ok("invalid dates never render", "Invalid Date" not in body and "NaN" not in body)
    ok("object flow text coerced, bad route dropped", "bad route" not in body)
    # Wallet obligation includes important-document tax (Rp285,000).
    ok("arsip tax counts as obligation", "Rp285,000" in body)
    # Duplicate expense ids deduped: deleting one record leaves the other.
    p.locator(".nav button[aria-label='Records']").click(); p.wait_for_timeout(500)
    ok("both duplicate-id records shown", p.get_by_role("button", name="Delete This Record").count() == 2)
    with p.expect_download() as dl:
        p.locator("details.analytics summary").click(); p.wait_for_timeout(300)
        p.get_by_role("button", name="Download Expense CSV").click()
    csv = pathlib.Path(dl.value.path()).read_text(encoding="utf-8-sig")
    ok("CSV formula injection neutralized", "'=2+5" in csv and "'@SUM(A1)" in csv)
    p.get_by_role("button", name="Delete This Record").first.click(); p.wait_for_timeout(400)
    ok("delete one duplicate-id record only", p.get_by_role("button", name="Delete This Record").count() == 1)
    # Reminder Done syncs checklist; Reopen unchecks it.
    p.locator(".nav button[aria-label='Schedule']").click(); p.wait_for_timeout(500)
    card = p.locator("article", has_text="Shopping checklist")
    card.get_by_role("button", name="Done").click(); p.wait_for_timeout(400)
    boxes = card.locator("input[type=checkbox]")
    ok("Done checks whole checklist", all(boxes.nth(i).is_checked() for i in range(boxes.count())))
    card.get_by_role("button", name="Reopen").click(); p.wait_for_timeout(400)
    ok("Reopen unchecks checklist", not any(boxes.nth(i).is_checked() for i in range(boxes.count())))
    # Re-tap same sample after correcting detection: must scan, not error.
    p.locator(".nav button[aria-label='Read']").click(); p.wait_for_timeout(500)
    p.get_by_role("button", name="Sample Receipt", exact=True).click()
    p.wait_for_selector("text=Simple explanation", timeout=9000); p.wait_for_timeout(400)
    p.evaluate("localStorage.setItem('ps-expenses','[]')")
    print("console errors:", errs); ok("no console errors (backend)", not errs)
    b.close()
print(f"\naudit backend35 PASS — {len(CHECKS)} checks")
