#!/usr/bin/env python3
"""Round 37 audit: PWA offline/install, calendar .ics export, family-summary
share, keyboard a11y (Alt+1..5, announcer, title, focus), stretched-link
ecosystem cards, history delete Undo, bundle/font sizes."""
import pathlib, sys, json
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
CHECKS = []
def ok(name, cond=True):
    CHECKS.append(name); print("PASS", name); assert cond, name

seed = {
  "ps-auto-speak": False,
  "ps-reminders": [
    {"id": 11, "label": "Renew vehicle registration; pay tax", "detail": "Total Rp285,000 at the Samsat office",
     "mode": "arsip", "done": False, "profile": "Me", "due": "2027-02-14",
     "checklist": [{"label": "Bring national ID", "done": True}, {"label": "Bring vehicle papers", "done": False}]},
    {"id": 12, "label": "Clinic check-up", "detail": "Bring the referral letter",
     "mode": "jadwal", "done": False, "profile": "Mother", "due": "2026-12-28", "checklist": []},
    {"id": 13, "label": "Finished thing", "detail": "done", "mode": "jadwal", "done": True,
     "profile": "Me", "due": "2026-12-20", "checklist": []},
  ],
  "ps-expenses": [{"id": 21, "date": "2026-12-25", "store": "Sample Grocery", "total": 116500,
                   "source": "auto-scan", "items": [{"name": "Rice 5 kg", "price": 72500, "category": "Staples"}]}],
  "ps-history": [{"id": 31, "mode": "struk", "title": "Sample Receipt", "when": "today", "sampleId": "struk"}],
}

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, accept_downloads=True)
    p = ctx.new_page()
    errs = []
    p.on("console", lambda m: errs.append(m.text) if m.type == "error" and "ERR_TUNNEL" not in m.text else None)
    p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(URL, wait_until="networkidle")
    p.evaluate("""(seed) => { localStorage.clear();
      for (const [k,v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v)); }""", seed)
    p.reload(wait_until="networkidle"); p.wait_for_timeout(700)

    # --- PWA: manifest, icons, service worker, offline reload ---
    man = p.evaluate("fetch('./manifest.webmanifest').then(r => r.json())")
    ok("manifest standalone + icons", man["display"] == "standalone" and len(man["icons"]) == 3)
    for icon in man["icons"]:
        st = p.evaluate(f"fetch('./{icon['src']}').then(r => r.status)")
        ok(f"icon {icon['src']} HTTP 200", st == 200)
    sw = p.evaluate("""async () => {
      const reg = await navigator.serviceWorker.ready;
      return { active: !!reg.active, scope: reg.scope }; }""")
    ok("service worker active", sw["active"])
    p.reload(wait_until="networkidle"); p.wait_for_timeout(600)  # let SW cache shell+assets
    ctx.set_offline(True)
    p.reload(wait_until="domcontentloaded"); p.wait_for_timeout(900)
    ok("offline reload still opens the app", p.locator("h1").first.inner_text().strip() != "")
    ok("offline records survive", p.evaluate("JSON.parse(localStorage.getItem('ps-reminders')).length") == 3)
    ctx.set_offline(False)
    p.reload(wait_until="networkidle"); p.wait_for_timeout(600)

    # --- Share family summary (stubbed Web Share captures the text) ---
    p.evaluate("""() => { window.__shared = null;
      Object.defineProperty(navigator, 'share', { configurable: true,
        value: async d => { window.__shared = d; } }); }""")
    p.get_by_role("button", name="Share Family Summary").click(); p.wait_for_timeout(400)
    shared = p.evaluate("window.__shared")
    ok("share sheet receives summary", bool(shared) and "PlainSight family summary" in shared["text"])
    ok("summary lists urgent action + money", "Renew vehicle registration" in shared["text"] and "Rp" in shared["text"])

    # --- Stretched-link ecosystem card: body click opens room, one tab stop ---
    card = p.locator(".eco-card").filter(has=p.get_by_role("button", name="Enter Wallet Room")).first
    card.scroll_into_view_if_needed(); p.wait_for_timeout(300)
    box = card.bounding_box()
    p.mouse.click(box["x"] + 24, box["y"] + 24); p.wait_for_timeout(600)
    ok("card body click opens Wallet room", "PlainSight Wallet" in p.locator("main h1").first.inner_text())
    p.get_by_role("button", name="← Back to Read").click(); p.wait_for_timeout(500)

    # --- Keyboard: Alt+4 -> Schedule, title + announcer + focus heading ---
    p.keyboard.press("Alt+4"); p.wait_for_timeout(700)
    ok("Alt+4 opens Schedule", "Reminders and checklists" in p.locator("main h1").first.inner_text())
    ok("document title follows screen", p.title().startswith("Reminders"))
    ok("live announcer speaks screen", "Reminders" in p.locator("[aria-live='polite'].sr-only").inner_text())
    ok("keyboard nav focuses heading", p.evaluate("document.activeElement.tagName") == "H1")

    # --- Calendar .ics export ---
    with p.expect_download() as dl:
        p.get_by_role("button", name="Add Dated Reminders to Calendar").click()
    path = dl.value.path()
    ics = pathlib.Path(path).read_text()
    ok("ics is a calendar", ics.startswith("BEGIN:VCALENDAR") and ics.count("BEGIN:VEVENT") == 2)
    ok("ics skips finished reminders", "Finished thing" not in ics)
    ok("ics escapes semicolons", "Renew vehicle registration\\; pay tax" in ics)
    ok("ics has day + hour alarms", ics.count("TRIGGER:-P1D") == 2 and ics.count("TRIGGER:-PT1H") == 2)
    ok("ics all-day dates", "DTSTART;VALUE=DATE:20270214" in ics and "DTEND;VALUE=DATE:20270215" in ics)
    ok("ics checklist carried", "[ ] Bring vehicle papers" in ics)

    # --- History delete-all: Undo toast, no native confirm ---
    p.keyboard.press("Alt+3"); p.wait_for_timeout(600)
    p.get_by_role("button", name="Delete All History").click(); p.wait_for_timeout(500)
    ok("history deleted without confirm dialog",
       p.evaluate("JSON.parse(localStorage.getItem('ps-history') || '[]').length") == 0)
    p.get_by_role("button", name="Undo").click(); p.wait_for_timeout(500)
    ok("history delete undone", p.evaluate("JSON.parse(localStorage.getItem('ps-history')).length") == 1)

    # --- Settings offline/install card + overflow, both viewports ---
    p.keyboard.press("Alt+5"); p.wait_for_timeout(600)
    ok("settings shows offline/install card", p.locator("text=Offline and install").count() >= 1)
    ok("settings shows keyboard shortcuts", p.locator("text=Alt+1 to Alt+5").count() >= 1)
    for name, vp in [("mobile", {"width": 390, "height": 844}), ("desktop", {"width": 1280, "height": 900})]:
        p.set_viewport_size(vp); p.wait_for_timeout(400)
        ov = p.evaluate("document.documentElement.scrollWidth - innerWidth")
        ok(f"overflow 0 {name} ({ov})", ov <= 0)
    p.set_viewport_size({"width": 390, "height": 844})
    p.keyboard.press("Alt+1"); p.wait_for_timeout(700)
    p.screenshot(path=str(ROOT / "screenshots/ronde37-mobile-read.png"))
    p.keyboard.press("Alt+4"); p.wait_for_timeout(700)
    p.screenshot(path=str(ROOT / "screenshots/ronde37-mobile-schedule.png"))
    ok("no console errors", not errs)
    ctx.close(); b.close()

# --- Bundle + font sizes from dist ---
assets = list((ROOT / "dist/assets").glob("*.js"))
index_js = max(assets, key=lambda f: f.stat().st_size)
ok(f"index JS shrank vs ronde36 610.46kB ({index_js.stat().st_size/1000:.1f}kB)",
   index_js.stat().st_size < 610460)
ok("confetti lazy chunk exists", any(f.name.startswith("reward-") for f in assets))
fonts = sum(f.stat().st_size for f in (ROOT / "dist/fonts").glob("*"))
ok(f"fonts subset woff2 ({fonts/1000:.0f}kB < 200kB, was 668kB)", fonts < 200000)
print(f"\nALL {len(CHECKS)} CHECKS PASS")
