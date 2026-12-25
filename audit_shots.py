#!/usr/bin/env python3
"""Visual + flow audit of PlainSight on desktop and mobile (English UI,
name-under-icon navbar: inactive tabs show the icon only, the active tab
shows the name below its icon; navigation clicks go through aria-label)."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
NAV = ["Read", "Records", "History", "Schedule", "Settings"]

def seed(page):
    page.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('ps-expenses', JSON.stringify([
        {id:2,date:'2026-12-23',store:'Sample Store',total:47000,source:'manual-fallback',items:[
          {name:'Bath soap',price:12000},{name:'Wheat biscuits',price:15000},{name:'Iced sweet tea',price:5000},{name:'Spinach bunch',price:15000}]}
      ]));
      localStorage.setItem('ps-reminders', JSON.stringify([]));
      localStorage.setItem('ps-history', JSON.stringify([]));
    }""")

def counts(page):
    return page.evaluate("""() => ({
      expenses: JSON.parse(localStorage.getItem('ps-expenses') || '[]'),
      reminders: JSON.parse(localStorage.getItem('ps-reminders') || '[]'),
      history: JSON.parse(localStorage.getItem('ps-history') || '[]')
    })""")

def overflow(page, name, label):
    ov = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    print(name, label, "overflow", ov)
    assert ov == 0, f"{name} {label} overflow {ov}"

def scan(page, chip):
    page.get_by_role("button", name=chip, exact=True).click()  # read automatically, no second click
    page.wait_for_selector("text=Simple explanation", timeout=8000)
    page.wait_for_timeout(250)

def nav_state(page):
    return page.evaluate("""() => {
      const btns = [...document.querySelectorAll('.nav button')];
      const ind = document.querySelector('.nav-indicator:not(.ghost)');
      return {
        labels: btns.map(b => b.getAttribute('aria-label')),
        current: btns.filter(b => b.getAttribute('aria-current') === 'page').map(b => b.getAttribute('aria-label')),
        labelOpacity: btns.map(b => +getComputedStyle(b.querySelector('.nav-lb')).opacity),
        labelBelow: btns.map(b => { const ic = b.querySelector('.nav-ic').getBoundingClientRect();
          const lb = b.querySelector('.nav-lb').getBoundingClientRect();
          return Math.round((lb.top - ic.bottom) * 10) / 10; }),
        btnSizes: btns.map(b => [Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]),
        badge: document.querySelector('.navbadge')?.textContent || null,
        indicator: ind ? ind.style.transform + '|' + ind.style.width : null,
      };
    }""")

def nav_tour(page, name):
    """15 tab switches: indicator must move, only the active name shows, under its icon."""
    seen = set()
    for i in range(15):
        target = NAV[(i + 1) % len(NAV)]
        page.locator(f".nav button[aria-label='{target}']").click()
        page.wait_for_function(
            "t => +getComputedStyle(document.querySelector(`.nav button[aria-label='${t}'] .nav-lb`)).opacity > 0.95",
            arg=target, timeout=5000)
        st = nav_state(page)
        assert st["labels"] == NAV, st
        assert st["current"] == [target], st
        opacity = dict(zip(st["labels"], st["labelOpacity"]))
        assert opacity[target] > 0.95, (target, opacity)       # active: name visible
        assert all(o <= 0.05 for lb, o in opacity.items() if lb != target), opacity  # others: icon only
        below = dict(zip(st["labels"], st["labelBelow"]))
        assert below[target] >= -1, (target, below)            # name sits below the icon
        assert len({tuple(x) for x in st["btnSizes"]}) == 1, st["btnSizes"]  # fixed tab size, no shift
        seen.add(st["indicator"])
    assert len(seen) >= 5, seen  # indicator really travelled between tabs
    print(name, "name-under-icon navbar 15 switches OK, indicator positions", len(seen))

def run(pw, name, viewport):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(500)
    seed(page); page.reload(wait_until="networkidle"); page.wait_for_timeout(500)
    overflow(page, name, "read")
    page.screenshot(path=OUT / f"{name}-viewport.png")
    page.screenshot(path=OUT / f"{name}-baca.png", full_page=True)

    # Receipt scan finishes -> recorded at once, no save press.
    scan(page, "Sample Receipt")
    page.wait_for_selector("text=Expense recorded automatically")
    assert page.get_by_role("button", name="Save to expense records").count() == 0
    data = counts(page)
    auto = [e for e in data["expenses"] if e.get("source") == "auto-scan"]
    assert len(data["expenses"]) == 2 and len(auto) == 1 and auto[0]["total"] == 116500, data
    assert auto[0]["store"] == "Sample Grocery (sample)", auto
    assert [i["name"] for i in auto[0]["items"]] == ["Rice 5 kg", "Cooking oil 1 L", "Eggs (10)"], auto
    assert len(data["history"]) == 1, data
    overflow(page, name, "receipt-result")
    page.screenshot(path=OUT / f"{name}-hasil-struk.png", full_page=True)
    print(name, "automatic receipt OK", auto[0]["store"], auto[0]["total"])

    # Undo, then restore from the scan proof.
    page.get_by_role("button", name="Undo Automatic Record").click(); page.wait_for_timeout(250)
    assert len(counts(page)["expenses"]) == 1
    page.get_by_role("button", name="Restore Automatic Record").click(); page.wait_for_timeout(250)
    assert len(counts(page)["expenses"]) == 2
    print(name, "undo/restore receipt OK")

    # Scanning the same sample again does not duplicate the record.
    scan(page, "Sample Receipt")
    page.wait_for_selector("text=This receipt is already recorded automatically")
    assert len(counts(page)["expenses"]) == 2
    print(name, "receipt anti-duplicate OK")

    # Document -> automatic checklist. Medicine -> automatic after dose confirmation.
    scan(page, "Sample Document")
    page.wait_for_selector("text=Checklist created automatically")
    assert any(r["label"] == "Document checklist" for r in counts(page)["reminders"])
    scan(page, "Sample Medicine")
    page.wait_for_selector("text=One safety check")
    assert not any(r["label"] == "Medicine reminder" for r in counts(page)["reminders"])
    page.get_by_label("I have checked the dose printed on the original packaging.").check()
    page.wait_for_selector("text=Reminder created automatically")
    assert any(r["label"] == "Medicine reminder" for r in counts(page)["reminders"])
    page.screenshot(path=OUT / f"{name}-hasil-obat.png", full_page=True)
    print(name, "checklist + medicine reminder OK")

    # Schedule badge stays visible on the icon-only tab.
    st = nav_state(page)
    assert st["badge"] and int(st["badge"]) >= 2, st
    print(name, "schedule badge visible OK", st["badge"])

    nav_tour(page, name)

    for label, shot in [("Records", "pengeluaran"), ("History", "riwayat"),
                        ("Schedule", "pengingat"), ("Settings", "pengaturan")]:
        page.locator(f".nav button[aria-label='{label}']").click()
        page.wait_for_timeout(680)
        overflow(page, name, shot)
        if shot == "pengeluaran":
            assert page.locator("details.manual-fallback").count() == 1
            assert not page.locator("details.manual-fallback").evaluate("el => el.open")
            assert page.get_by_text("Automatic from scan").count() >= 1
            assert page.get_by_text("Rp116,500").count() >= 1
        page.screenshot(path=OUT / f"{name}-{shot}.png", full_page=True)
    browser.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        run(pw, "desktop", {"width": 1280, "height": 900})
        run(pw, "mobile", {"width": 390, "height": 844})
    print("audit shots done")
