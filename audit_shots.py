#!/usr/bin/env python3
"""Audit visual PlainSight: screenshot desktop+mobile semua halaman/mode."""
import pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/plainsight/"

def seed(page):
    page.evaluate("""() => {
      localStorage.setItem('ps-expenses', JSON.stringify([
        {id:1,date:'2026-12-24',store:'Warung Berkah Contoh',total:116500,items:[
          {name:'Beras 5 kg',price:72500},{name:'Minyak goreng 1 L',price:18000},{name:'Telur 10 butir',price:26000}]},
        {id:2,date:'2026-12-23',store:'Toko Contoh',total:47000,items:[
          {name:'Sabun mandi',price:12000},{name:'Biskuit gandum',price:15000},{name:'Es teh manis',price:5000},{name:'Bayam seikat',price:15000}]}
      ]));
      localStorage.setItem('ps-reminders', JSON.stringify([
        {id:1,label:'Buat pengingat minum obat',detail:'3 kali sehari sesudah makan',mode:'obat',done:false}]));
    }""")

def run(pw, name, viewport):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(700)
    seed(page); page.reload(wait_until="networkidle")
    overflow = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    page.screenshot(path=OUT / f"{name}-baca.png", full_page=True)
    print(name, "baca overflow", overflow)
    # hasil struk
    page.get_by_role("button", name="Contoh Struk").click()
    page.get_by_role("button", name="Bacakan untuk Saya").click()
    page.wait_for_selector("text=Penjelasan sederhana", timeout=8000)
    page.screenshot(path=OUT / f"{name}-hasil-struk.png", full_page=True)
    page.get_by_role("button", name="Simpan ke catatan pengeluaran").click()
    page.wait_for_timeout(400)
    for label, shot in [("Catatan", "pengeluaran"), ("Riwayat", "riwayat"),
                        ("Pengingat", "pengingat"), ("Bantuan", "bantuan")]:
        page.get_by_role("button", name=label, exact=False).first.click()
        page.wait_for_timeout(450)
        ov = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        page.screenshot(path=OUT / f"{name}-{shot}.png", full_page=True)
        print(name, shot, "overflow", ov)
    browser.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        run(pw, "desktop", {"width": 1280, "height": 900})
        run(pw, "mobile", {"width": 390, "height": 844})
    print("selesai")
