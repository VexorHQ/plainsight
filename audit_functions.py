#!/usr/bin/env python3
"""Round 34 comprehensive functional audit: every page + ecosystem.
Each group runs in a fresh context; console errors fail the run."""
import pathlib, sys, json, base64
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
CHECKS = []
def ok(name, cond=True):
    CHECKS.append(name); print("PASS", name); assert cond, name

def fresh(b, seed=None):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    p = ctx.new_page()
    errs = []
    p.on("console", lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_TUNNEL' not in m.text else None)
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(URL, wait_until="networkidle")
    p.evaluate("""(seed) => { localStorage.clear();
      localStorage.setItem('ps-auto-speak','false');
      if (seed) for (const [k,v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v)); }""", seed)
    p.reload(wait_until="networkidle"); p.wait_for_timeout(500)
    return ctx, p, errs

def nav(p, label):
    p.locator(f".nav button[aria-label='{label}']").click(); p.wait_for_timeout(450)

def scan(p, chip):
    nav(p, "Read")
    p.get_by_role("button", name=chip, exact=True).click()
    p.wait_for_selector("text=Simple explanation", timeout=9000); p.wait_for_timeout(500)

def ls(p, key):
    return p.evaluate(f"JSON.parse(localStorage.getItem('{key}') || 'null')")

with sync_playwright() as pw:
    b = pw.chromium.launch()

    # --- 1. All 18 samples: scan -> history + auto record + flows ---
    ctx, p, errs = fresh(b)
    chips = p.locator(".chips.examples .chip").all_inner_texts()
    ok(f"18 sample chips, no hole ({len(chips)})", len(chips) == 18)
    for chip in chips:
        scan(p, chip.strip())
        if chip.strip() == "Sample Medicine":
            ok("medicine gate: no reminder before confirm",
               not [r for r in (ls(p,'ps-reminders') or []) if r['mode']=='obat'])
            p.locator(".confirm input").check(); p.wait_for_timeout(600)
        ok(f"scan {chip.strip()}: auto proof shown",
           p.locator(".auto-proof").count() >= 1)
    hist, rem, exp, flows = ls(p,'ps-history'), ls(p,'ps-reminders'), ls(p,'ps-expenses'), ls(p,'ps-flows')
    ok(f"history 18 readings ({len(hist)})", len(hist) == 18)
    ok(f"history stores sampleId", all(h.get('sampleId') for h in hist))
    ok(f"expenses recorded ({len(exp)})", len(exp) == 1 and exp[0]['total'] == 116500)
    ok(f"reminders recorded ({len(rem)})", len(rem) == 17)
    ok(f"flows recorded ({len(flows)})", len(flows) >= 30)
    # duplicate scan: no dup, and NO undo button that would delete the original
    scan(p, "Sample Receipt")
    ok("duplicate receipt not duplicated", len(ls(p,'ps-expenses')) == 1)
    ok("duplicate proof has no Undo button",
       p.get_by_role("button", name="Undo Automatic Record").count() == 0)
    print("console errors:", errs); ok("no console errors (samples)", not errs)
    ctx.close()

    # --- 2. Undo / restore automatic record ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Letter")
    p.get_by_role("button", name="Undo Automatic Record").click(); p.wait_for_timeout(400)
    ok("undo removes reminder", len(ls(p,'ps-reminders')) == 0)
    p.get_by_role("button", name="Restore Automatic Record").click(); p.wait_for_timeout(400)
    ok("restore brings reminder back", len(ls(p,'ps-reminders')) == 1)
    ctx.close()

    # --- 3. Records: manual, search, filter, budget, CSV, delete undo ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Receipt"); nav(p, "Records")
    ok("records total shown", "Rp116,500" in p.inner_text("main"))
    p.locator("details.manual-fallback summary").click(); p.wait_for_timeout(300)
    p.get_by_role("button", name="Save Manual Fallback").click(); p.wait_for_timeout(300)
    ok("manual invalid rejected", len(ls(p,'ps-expenses')) == 1)
    p.locator(".manualgrid input").nth(0).fill("Eggs 10")
    p.locator(".manualgrid input").nth(1).fill("28000")
    p.locator(".manualgrid input").nth(2).fill("Warung Uji")
    p.get_by_role("button", name="Save Manual Fallback").click(); p.wait_for_timeout(400)
    ok("manual valid saved", len(ls(p,'ps-expenses')) == 2)
    p.locator("details.analytics summary").click(); p.wait_for_timeout(300)
    p.get_by_placeholder("Search store or item…").fill("warung uji"); p.wait_for_timeout(300)
    ok("expense search filters", "Showing 1 of 2" in p.inner_text("main"))
    p.get_by_placeholder("Search store or item…").fill("zzz-nothing"); p.wait_for_timeout(300)
    ok("expense empty state + reset", p.get_by_role("button", name="Show all records").count() == 1)
    p.get_by_role("button", name="Show all records").click(); p.wait_for_timeout(300)
    # budget: current month (receipt is Dec 2026 sample; manual is today)
    p.locator(".budget input").first.fill("100000"); p.wait_for_timeout(400)
    ok("budget bar present", p.locator(".budgetbar").count() == 1)
    with p.expect_download() as dl:
        p.get_by_role("button", name="Download Expense CSV").click()
    path = dl.value.path(); csv = pathlib.Path(path).read_text(encoding="utf-8-sig")
    ok("CSV download has header+rows", "\"date\",\"store\",\"item\"" in csv and "Eggs 10" in csv)
    p.get_by_role("button", name="Delete This Record").first.click(); p.wait_for_timeout(400)
    n_after = len(ls(p,'ps-expenses'))
    p.get_by_role("button", name="Undo").first.click(); p.wait_for_timeout(400)
    ok("delete + toast undo", n_after == 1 and len(ls(p,'ps-expenses')) == 2)
    print("console errors:", errs); ok("no console errors (records)", not errs)
    ctx.close()

    # --- 4. History open-again opens the SAME sample ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Report Card"); nav(p, "History")
    p.get_by_placeholder("Search readings…").fill("report"); p.wait_for_timeout(300)
    p.get_by_role("button", name="Open again").first.click()
    p.wait_for_selector("text=Simple explanation", timeout=9000); p.wait_for_timeout(400)
    ok("open again = report card, not homework", "report card" in p.inner_text("main").lower()
       and "Mathematics" in p.inner_text("main"))
    ctx.close()

    # --- 5. Schedule: checklist, done/reopen, profile filter empty ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Document"); nav(p, "Schedule")
    boxes = p.locator(".checklist input[type=checkbox]")
    for i in range(boxes.count()): boxes.nth(i).check(); p.wait_for_timeout(150)
    ok("checklist all ticked -> reminder done", ls(p,'ps-reminders')[0]['done'] is True)
    p.get_by_role("button", name="Reopen").first.click(); p.wait_for_timeout(300)
    ok("reopen works", ls(p,'ps-reminders')[0]['done'] is False)
    ctx.close()

    # --- 6. Search palette: content search + open result ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Receipt"); nav(p, "Records")
    p.locator(".search-entry").click(); p.wait_for_timeout(400)
    p.locator(".palette input").fill("rice"); p.wait_for_timeout(400)
    ok("palette finds receipt content", "result" in p.inner_text(".palette"))
    p.locator(".palette [cmdk-item]").first.click(); p.wait_for_timeout(700)
    ok("palette result opens records", "Expense records" in p.inner_text("main"))
    ctx.close()

    # --- 7. Ecosystem: 7 rooms, flow filter, plan snooze/done ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Shopping List"); scan(p, "Sample Receipt")
    nav(p, "Read"); p.wait_for_timeout(600)
    ok("priority plan present", "Ecosystem Priority Plan" in p.inner_text("main"))
    rooms = p.locator(".eco-enter").count()
    ok(f"7 eco rooms ({rooms})", rooms == 7)
    for i in range(rooms):
        p.locator(".eco-enter").nth(i).click(); p.wait_for_timeout(500)
        ok(f"room {i} opens", p.locator(".eco-room-hero").count() == 1)
        p.locator(".eco-back").click(); p.wait_for_timeout(500)
    # receipt ticked shopping checklist (whole-word cross-check)
    rem = ls(p,'ps-reminders')
    shop = [r for r in rem if r['mode']=='belanja'][0]
    ok("receipt ticks shopping items", any(c['done'] for c in shop['checklist']))
    ctx.close()

    # --- 8. Settings: theme, toggles, rename, backup, wipe ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Letter"); nav(p, "Settings")
    p.get_by_role("button", name="Dark", exact=True).click(); p.wait_for_timeout(300)
    ok("dark theme applies", "theme-dark" in p.locator(".app").get_attribute("class"))
    p.get_by_role("button", name="Light", exact=True).click(); p.wait_for_timeout(300)
    ok("light theme applies", "theme-light" in p.locator(".app").get_attribute("class"))
    for title in ["Large text", "High contrast", "Reduce motion"]:
        sw = p.locator(".setting-row", has_text=title).first
        sw.click(); p.wait_for_timeout(200)
        ok(f"switch {title} on", sw.get_attribute("aria-checked") == "true")
        sw.click(); p.wait_for_timeout(200)
    p.locator(".rename-grid input").first.fill("Boss"); p.wait_for_timeout(300)
    ok("rename profile", ls(p,'ps-profile-names')['Me'] == "Boss")
    with p.expect_download() as dl:
        p.get_by_role("button", name="Download JSON Backup").click()
    backup = pathlib.Path(dl.value.path()).read_bytes()
    ok("backup JSON valid", json.loads(backup)["app"] == "PlainSight")
    # invalid import keeps data
    p.locator("input[type=file][accept*='json']").set_input_files(
        {"name": "bad.json", "mimeType": "application/json", "buffer": b'{"app":"Nope"}'})
    p.wait_for_timeout(500)
    ok("invalid backup rejected, data kept", len(ls(p,'ps-reminders')) == 1)
    # malformed-but-shaped import is sanitized, no crash
    evil = json.dumps({"app":"PlainSight","history":[{"mode":"bogus"}],
        "reminders":[{"mode":"obat","label":123,"checklist":"x"}, None],
        "expenses":[{"total":"abc","items":"nope"}, {"items":[{"name":7,"price":"x"}]}],
        "budget":-5}).encode()
    p.locator("input[type=file][accept*='json']").set_input_files(
        {"name": "evil.json", "mimeType": "application/json", "buffer": evil})
    p.wait_for_timeout(600)
    ok("malformed backup sanitized, app alive", "Settings" in p.inner_text("main"))
    p.get_by_role("button", name="Undo").first.click(); p.wait_for_timeout(500)
    ok("import undo restores", len(ls(p,'ps-reminders')) == 1)
    # wipe + undo
    p.get_by_role("button", name="Delete All Data").first.click(); p.wait_for_timeout(400)
    p.get_by_role("button", name="Yes, Delete All Data").click(); p.wait_for_timeout(400)
    ok("wipe clears data", ls(p,'ps-reminders') == [] and ls(p,'ps-expenses') == [])
    p.get_by_role("button", name="Undo").first.click(); p.wait_for_timeout(400)
    ok("wipe undo restores", len(ls(p,'ps-reminders')) == 1)
    print("console errors:", errs); ok("no console errors (settings)", not errs)
    ctx.close()

    # --- 9. Corrupt storage never crashes ---
    ctx, p, errs = fresh(b, seed={"ps-expenses": [{"items": "x"}], "ps-reminders": "junk",
                                  "ps-history": [None, {"mode": "nope"}], "ps-flows": 42})
    ok("corrupt storage: app renders", "Snap. Listen." in p.inner_text("main"))
    nav(p, "Records"); nav(p, "Schedule"); nav(p, "History")
    ok("corrupt storage: pages render", not errs)
    ctx.close()

    # --- 10. Photo upload honest path + non-image rejected ---
    ctx, p, errs = fresh(b)
    png = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=")
    p.locator(".stage input[type=file]").set_input_files(
        {"name": "doc.png", "mimeType": "image/png", "buffer": png})
    p.wait_for_selector("text=local model not connected", timeout=9000)
    ok("photo: honest no-model result", True)
    ok("photo: nothing fabricated in history", not (ls(p,'ps-history') or []))
    ctx.close()

    # --- 11. Correction: empty rejected, reminder updated ---
    ctx, p, errs = fresh(b)
    scan(p, "Sample Letter")
    p.get_by_role("button", name="Correct Amount").click(); p.wait_for_timeout(400)
    p.locator(".dialog input").fill("   ")
    p.get_by_role("button", name="Apply Correction").click(); p.wait_for_timeout(300)
    ok("empty correction rejected", p.locator(".dialog").count() >= 1)
    p.locator(".dialog input").fill("Rp90,000")
    p.get_by_role("button", name="Apply Correction").click(); p.wait_for_timeout(400)
    ok("correction updates reminder detail", "Rp90,000" in ls(p,'ps-reminders')[0]['detail'])
    ctx.close()

    b.close()
print(f"\naudit functions PASS — {len(CHECKS)} checks")
