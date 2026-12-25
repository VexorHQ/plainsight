#!/usr/bin/env python3
"""Ecosystem audit (round 27): seven sub-projects incl. PlainSight Learn,
no network map, Ecosystem Priority Plan, chained flows, combined insights.
English UI; navbar clicks go through aria-label (icon-only inactive tabs)."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"

def overflow(page, name, label):
    ov = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    print(name, label, "overflow", ov)
    assert ov == 0, f"{name} {label} overflow {ov}"

def scan(page, chip):
    page.get_by_role("button", name=chip, exact=True).first.click()
    page.wait_for_selector("text=Simple explanation", timeout=9000)
    page.wait_for_timeout(350)

def run(pw, name, viewport):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(500)
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle"); page.wait_for_timeout(600)
    # Ecosystem hub complete, seven sub-projects including Learn
    for txt in ["PlainSight Ecosystem", "7", "connected sub-projects", "Latest data flows",
                "Combined insights", "Enter Wallet Room", "Enter Business Room",
                "Enter Civic Room", "Enter Learn Room", "PlainSight Learn"]:
        assert page.get_by_text(txt, exact=False).count() >= 1, txt
    assert page.locator(".eco-map").count() == 0, "network map still present"
    assert page.locator(".eco-node").count() == 0, "map nodes still present"
    assert page.get_by_text("Ecosystem Priority Plan", exact=False).count() >= 1
    print(name, "no map + priority plan + Learn present OK")
    overflow(page, name, "ecosystem-hub")
    page.locator(".ecosystem").screenshot(path=OUT / f"{name}-ekosistem-hub.png")
    page.screenshot(path=OUT / f"{name}-viewport.png")
    print(name, "ecosystem hub OK")

    # Real cross flow: Family shopping checklist ticked by a Wallet receipt
    scan(page, "Sample Shopping List")
    page.wait_for_selector("text=Checklist created automatically")
    scan(page, "Sample Shop Stock")
    page.wait_for_selector("text=Checklist created automatically")
    scan(page, "Sample Receipt")
    page.wait_for_selector("text=Expense recorded automatically")
    data = page.evaluate("""() => ({
      flows: JSON.parse(localStorage.getItem('ps-flows') || '[]'),
      reminders: JSON.parse(localStorage.getItem('ps-reminders') || '[]'),
      expenses: JSON.parse(localStorage.getItem('ps-expenses') || '[]') })""")
    shopping = [r for r in data["reminders"] if r["mode"] == "belanja"][0]
    checked = [c["label"] for c in shopping["checklist"] if c["done"]]
    assert "Rice 5 kg" in checked and "Eggs 1 kg" in checked, checked
    stock = [r for r in data["reminders"] if r["mode"] == "stok"][0]
    stock_checked = [c["label"] for c in stock["checklist"] if c["done"]]
    assert "Eggs" in stock_checked and "Rice 5 kg" in stock_checked, stock_checked
    print(name, "receipt ticks Business stock-up OK", stock_checked)
    tos = {f["to"] for f in data["flows"]}
    assert {"dompet", "keluarga", "usaha"} <= tos, data["flows"]
    assert any("ticked automatically" in f["what"] for f in data["flows"]), data["flows"]
    print(name, "cross flows OK", checked, "flows", len(data["flows"]))

    # PlainSight Learn: homework checklist + report card, flows with proof
    scan(page, "Sample Homework")
    page.wait_for_selector("text=Checklist created automatically")
    scan(page, "Sample Report Card")
    page.wait_for_selector("text=Reminder created automatically")
    data = page.evaluate("""() => ({
      flows: JSON.parse(localStorage.getItem('ps-flows') || '[]'),
      reminders: JSON.parse(localStorage.getItem('ps-reminders') || '[]') })""")
    hw = [r for r in data["reminders"] if r["mode"] == "pelajaran"]
    assert hw and hw[0]["label"] == "Homework checklist", hw
    assert [c["label"] for c in hw[0]["checklist"]] == [
        "Math homework page 42", "Bring science workbook", "Sign permission slip"], hw
    assert any(r["mode"] == "nilai" and r["label"] == "Parent-teacher meeting"
               for r in data["reminders"]), data["reminders"]
    learn_flows = [f for f in data["flows"] if f["to"] == "belajar" or f["from"] == "belajar"]
    assert any(f["from"] == "baca" and f["to"] == "belajar" for f in learn_flows), learn_flows
    assert any(f["from"] == "belajar" and f["to"] == "keluarga" and f.get("depth") == 2
               for f in learn_flows), learn_flows
    assert any(f["from"] == "belajar" and f["to"] == "dompet" and f.get("depth") == 2
               for f in learn_flows), learn_flows
    print(name, "Learn homework + report card flows OK", len(learn_flows), "learn flows")

    page.locator(".ecosystem").screenshot(path=OUT / f"{name}-ekosistem-data.png")
    assert page.get_by_text("ticked automatically", exact=False).count() >= 1
    print(name, "flow feed visible OK")
    # Debt book for Business, STNK for Civic, medicine for Health
    scan(page, "Sample Debt Book"); page.wait_for_selector("text=Reminder created automatically")
    scan(page, "Sample Vehicle Registration"); page.wait_for_selector("text=Reminder created automatically")
    data2 = page.evaluate("""() => ({
      flows: JSON.parse(localStorage.getItem('ps-flows') || '[]'),
      reminders: JSON.parse(localStorage.getItem('ps-reminders') || '[]') })""")
    chains = [f for f in data2["flows"] if f.get("depth") == 2]
    assert any(f["from"] == "warga" and f["to"] == "dompet" for f in chains), chains
    assert any(f["from"] == "usaha" and f["to"] == "dompet" for f in chains), chains
    assert any(f["from"] == "dompet" and f["to"] == "keluarga" for f in chains), chains
    assert any(f["from"] == "belajar" and f["to"] == "keluarga" for f in chains), chains
    assert any(r["mode"] == "arsip" for r in data2["reminders"]), data2["reminders"]
    print(name, "chained flows + Civic + Learn OK", len(chains), "chains")
    # Combined insights from real data, incl. Learn; filter flows per sub-project
    page.evaluate("document.querySelector('.eco-insights')?.scrollIntoView()"); page.wait_for_timeout(400)
    assert page.get_by_text("Combined insights", exact=False).count() >= 1
    assert page.get_by_text("Combined Wallet and Business money position", exact=False).count() >= 1
    assert page.get_by_text("Important Civic documents tracked", exact=False).count() >= 1
    assert page.get_by_text("Learn: subject below target", exact=False).count() >= 1
    assert page.get_by_text("Learn: homework not ready yet", exact=False).count() >= 1
    page.locator(".eco-insights").screenshot(path=OUT / f"{name}-wawasan.png")
    page.get_by_role("button", name="Civic", exact=True).first.click(); page.wait_for_timeout(400)
    assert page.get_by_text("chained flow", exact=False).count() >= 1
    page.locator(".eco-feed").screenshot(path=OUT / f"{name}-aliran-warga.png")
    page.get_by_role("button", name="Learn", exact=True).first.click(); page.wait_for_timeout(400)
    assert page.get_by_text("Homework becomes a tickable checklist", exact=False).count() >= 1
    page.get_by_role("button", name="All", exact=True).first.click(); page.wait_for_timeout(300)
    print(name, "insights + flow filter incl. Learn OK")
    scan(page, "Sample Medicine"); page.wait_for_selector("text=One safety check")
    page.get_by_label("I have checked the dose printed on the original packaging.").check()
    page.wait_for_selector("text=Reminder created automatically")

    # Search finds Learn content under its own group
    page.locator(".nav button[aria-label='Records']").click(); page.wait_for_timeout(680)
    page.get_by_role("button", name="Search all your records").click(); page.wait_for_timeout(500)
    page.get_by_placeholder("Search rice, medicine, clinic…").fill("homework")
    page.wait_for_timeout(600)
    assert page.get_by_text("Homework checklist", exact=False).count() >= 1
    assert page.get_by_text("Learn (", exact=False).count() >= 1
    page.keyboard.press("Escape"); page.wait_for_timeout(400)
    page.locator(".nav button[aria-label='Read']").click(); page.wait_for_timeout(680)
    print(name, "search finds Learn homework OK")

    # A room for every sub-project, Learn included
    for room, expect in [("Business", "unpaid receivables"), ("Wallet", "receivables from Business"),
                         ("Health", "active medicine reminders"), ("Family", "shopping ticked"),
                         ("Civic", "important documents tracked"), ("Learn", "homework items ready"),
                         ("Read", "data flows recorded")]:
        page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(250)
        page.evaluate("document.querySelector('.eco-grid')?.scrollIntoView()"); page.wait_for_timeout(350)
        page.get_by_role("button", name=f"Enter {room} Room").click()  # ronde37: aria-label adds sub-project name
        page.wait_for_selector("text=Sub-project room")
        page.wait_for_timeout(450)
        assert page.get_by_text(expect, exact=False).count() >= 1, (room, expect)
        assert page.get_by_text("data flows", exact=False).count() >= 1
        assert page.get_by_text("Connected with", exact=False).count() >= 1
        overflow(page, name, f"room-{room.lower()}")
        page.screenshot(path=OUT / f"{name}-ruang-{room.lower()}.png")
        print(name, "room", room, "OK")
        page.get_by_role("button", name="← Back to Read").click(); page.wait_for_timeout(350)

    # Priority Plan: sorted by score, open reasons, Learn practice action,
    # persistent snooze, finish from the panel
    page.evaluate("document.querySelector('.eco-plan')?.scrollIntoView()"); page.wait_for_timeout(450)
    assert page.locator(".eco-map").count() == 0 and page.locator(".eco-node").count() == 0
    assert page.get_by_text("Plan home practice for the subject below target", exact=False).count() >= 1
    assert page.get_by_text("Homework checklist", exact=False).count() >= 1
    scores = page.evaluate("Array.from(document.querySelectorAll('.eco-action .eco-score b')).map(e => Number(e.textContent))")
    assert len(scores) >= 3, scores
    assert scores == sorted(scores, reverse=True), f"scores not sorted descending: {scores}"
    assert page.locator(".eco-reasons em").count() >= len(scores), "score reasons not shown"
    assert page.get_by_text("money involved", exact=False).count() >= 1
    page.locator(".eco-plan").screenshot(path=OUT / f"{name}-rencana-prioritas.png")
    print(name, "plan sorted by score OK", scores)
    first_title = page.locator(".eco-action strong").first.inner_text()
    page.locator(".eco-action").first.get_by_role("button", name="Snooze to Tomorrow").click()
    page.wait_for_timeout(500)
    assert page.get_by_text("snoozed until tomorrow", exact=False).count() >= 1
    snooze = page.evaluate("JSON.parse(localStorage.getItem('ps-action-snooze') || '{}')")
    assert len(snooze) >= 1, snooze
    page.reload(wait_until="networkidle"); page.wait_for_timeout(600)
    page.evaluate("document.querySelector('.eco-plan')?.scrollIntoView()"); page.wait_for_timeout(400)
    assert page.locator(".eco-action strong", has_text=first_title).count() == 0, "snoozed action reappeared after reload"
    print(name, "persistent snooze OK", first_title, snooze)
    page.get_by_role("button", name="Show Snoozed", exact=False).click(); page.wait_for_timeout(400)
    assert page.locator(".eco-action strong", has_text=first_title).count() >= 1
    page.locator(".eco-action", has_text=first_title).first.get_by_role("button", name="Cancel Snooze").click()
    page.wait_for_timeout(500)
    assert page.evaluate("Object.keys(JSON.parse(localStorage.getItem('ps-action-snooze') || '{}')).length") == 0
    print(name, "cancel snooze OK")
    done_btn = page.locator(".eco-action").first.get_by_role("button", name="Done")
    if done_btn.count():
        before = page.evaluate("JSON.parse(localStorage.getItem('ps-reminders') || '[]').filter(r => r.done).length")
        done_btn.click(); page.wait_for_timeout(600)
        after = page.evaluate("JSON.parse(localStorage.getItem('ps-reminders') || '[]').filter(r => r.done).length")
        assert after == before + 1, (before, after)
        print(name, "finish from panel OK", before, "->", after)
    page.evaluate("document.querySelector('.eco-plan')?.scrollIntoView()"); page.wait_for_timeout(350)
    page.locator(".eco-action").first.get_by_role("button", name="Room", exact=False).click()
    page.wait_for_selector("text=Sub-project room"); page.wait_for_timeout(400)
    page.screenshot(path=OUT / f"{name}-ekosistem-viewport.png")
    overflow(page, name, "plan-open-room")
    print(name, "open room from plan OK")
    browser.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        run(pw, "desktop", {"width": 1280, "height": 900})
        run(pw, "mobile", {"width": 390, "height": 844})
    print("ecosystem audit done")
