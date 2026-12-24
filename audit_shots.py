#!/usr/bin/env python3
"""Audit visual + alur otomatis PlainSight desktop dan mobile."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"

def seed(page):
    page.evaluate("""() => {
      localStorage.clear();
      localStorage.setItem('ps-expenses', JSON.stringify([
        {id:2,date:'2026-12-23',store:'Toko Contoh',total:47000,source:'manual-cadangan',items:[
          {name:'Sabun mandi',price:12000},{name:'Biskuit gandum',price:15000},{name:'Es teh manis',price:5000},{name:'Bayam seikat',price:15000}]}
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
    page.get_by_role("button", name=chip, exact=True).click()  # langsung dibaca otomatis, tanpa klik kedua
    page.wait_for_selector("text=Penjelasan sederhana", timeout=8000)
    page.wait_for_timeout(250)

def run(pw, name, viewport):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(500)
    seed(page); page.reload(wait_until="networkidle"); page.wait_for_timeout(500)
    overflow(page, name, "baca")
    page.screenshot(path=OUT / f"{name}-viewport.png")
    page.screenshot(path=OUT / f"{name}-baca.png", full_page=True)

    # Nota selesai scan -> langsung tercatat, tanpa klik simpan.
    scan(page, "Contoh Struk")
    page.wait_for_selector("text=Pengeluaran sudah tercatat otomatis")
    assert page.get_by_role("button", name="Simpan ke catatan pengeluaran").count() == 0
    data = counts(page)
    auto = [e for e in data["expenses"] if e.get("source") == "scan-otomatis"]
    assert len(data["expenses"]) == 2 and len(auto) == 1 and auto[0]["total"] == 116500, data
    assert len(data["history"]) == 1, data
    overflow(page, name, "hasil-struk-otomatis")
    page.screenshot(path=OUT / f"{name}-hasil-struk.png", full_page=True)
    print(name, "nota otomatis OK", auto[0]["store"], auto[0]["total"])

    # Urungkan lalu pulihkan dari bukti hasil scan.
    page.get_by_role("button", name="Urungkan Catatan Otomatis").click(); page.wait_for_timeout(250)
    assert len(counts(page)["expenses"]) == 1
    page.get_by_role("button", name="Pulihkan Catatan Otomatis").click(); page.wait_for_timeout(250)
    assert len(counts(page)["expenses"]) == 2
    print(name, "urungkan/pulihkan nota OK")

    # Scan contoh yang sama lagi tidak mendobelkan catatan.
    scan(page, "Contoh Struk")
    page.wait_for_selector("text=Nota ini sudah tercatat otomatis")
    assert len(counts(page)["expenses"]) == 2
    print(name, "anti-dobel nota OK")

    # Dokumen -> checklist otomatis. Obat -> otomatis sesudah konfirmasi dosis.
    scan(page, "Contoh Dokumen")
    page.wait_for_selector("text=Checklist sudah dibuat otomatis")
    assert any(r["label"] == "Checklist berkas" for r in counts(page)["reminders"])
    scan(page, "Contoh Obat")
    page.wait_for_selector("text=Satu pemeriksaan keamanan")
    assert not any(r["label"] == "Pengingat minum obat" for r in counts(page)["reminders"])
    page.get_by_label("Saya sudah memeriksa dosis tertulis pada kemasan asli.").check()
    page.wait_for_selector("text=Pengingat sudah dibuat otomatis")
    assert any(r["label"] == "Pengingat minum obat" for r in counts(page)["reminders"])
    page.screenshot(path=OUT / f"{name}-hasil-obat.png", full_page=True)
    print(name, "checklist + pengingat obat otomatis OK")

    for label, shot in [("Catatan", "pengeluaran"), ("Riwayat", "riwayat"),
                        ("Jadwal", "pengingat"), ("Setting", "pengaturan")]:
        page.locator(".nav button").filter(has_text=label).first.click()
        page.wait_for_timeout(500)
        overflow(page, name, shot)
        if shot == "pengeluaran":
            assert page.locator("details.manual-fallback").count() == 1
            assert not page.locator("details.manual-fallback").evaluate("el => el.open")
            assert page.get_by_text("Otomatis dari scan").count() >= 1
        page.screenshot(path=OUT / f"{name}-{shot}.png", full_page=True)
    browser.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        run(pw, "desktop", {"width": 1280, "height": 900})
        run(pw, "mobile", {"width": 390, "height": 844})
    print("selesai")
