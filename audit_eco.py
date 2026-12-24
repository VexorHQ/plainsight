#!/usr/bin/env python3
"""Audit ekosistem ronde 23: peta jaringan dihapus, Rencana Prioritas Ekosistem, enam sub-projek, Warga, aliran berantai, wawasan gabungan."""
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
    page.wait_for_selector("text=Penjelasan sederhana", timeout=9000)
    page.wait_for_timeout(350)

def run(pw, name, viewport):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(500)
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle"); page.wait_for_timeout(600)
    # Hub ekosistem tampil lengkap
    for txt in ["Ekosistem PlainSight", "6", "sub-projek terhubung", "Aliran data terbaru",
                "Wawasan gabungan", "Masuk Ruang Dompet", "Masuk Ruang Usaha", "Masuk Ruang Warga"]:
        assert page.get_by_text(txt, exact=False).count() >= 1, txt
    # Ronde 23: peta jaringan node DIHAPUS atas permintaan Junes
    assert page.locator(".eco-map").count() == 0, "peta jaringan masih ada"
    assert page.locator(".eco-node").count() == 0, "node peta masih ada"
    assert page.get_by_text("Peta jaringan ekosistem").count() == 0
    assert page.get_by_text("Rencana Prioritas Ekosistem", exact=False).count() >= 1
    print(name, "peta terhapus + panel rencana tampil OK")
    overflow(page, name, "hub-ekosistem")
    page.locator(".ecosystem").screenshot(path=OUT / f"{name}-ekosistem-hub.png")
    page.screenshot(path=OUT / f"{name}-viewport.png")
    print(name, "hub ekosistem OK")

    # Alur lintas nyata: checklist belanja Keluarga tercetang oleh nota Dompet
    scan(page, "Contoh Daftar Belanja")
    page.wait_for_selector("text=Checklist sudah dibuat otomatis")
    scan(page, "Contoh Stok Warung")
    page.wait_for_selector("text=Checklist sudah dibuat otomatis")
    scan(page, "Contoh Struk")
    page.wait_for_selector("text=Pengeluaran sudah tercatat otomatis")
    data = page.evaluate("""() => ({
      flows: JSON.parse(localStorage.getItem('ps-flows') || '[]'),
      reminders: JSON.parse(localStorage.getItem('ps-reminders') || '[]'),
      expenses: JSON.parse(localStorage.getItem('ps-expenses') || '[]') })""")
    belanja = [r for r in data["reminders"] if r["mode"] == "belanja"][0]
    checked = [c["label"] for c in belanja["checklist"] if c["done"]]
    assert "Beras 5 kg" in checked and "Telur 1 kg" in checked, checked
    stok = [r for r in data["reminders"] if r["mode"] == "stok"][0]
    stok_checked = [c["label"] for c in stok["checklist"] if c["done"]]
    assert "Telur" in stok_checked and "Beras 5 kg" in stok_checked, stok_checked
    print(name, "nota mencentang kulakan Usaha OK", stok_checked)
    tos = {f["to"] for f in data["flows"]}
    assert {"dompet", "keluarga", "usaha"} <= tos, data["flows"]
    assert any("tercetang otomatis" in f["what"] for f in data["flows"]), data["flows"]
    print(name, "aliran lintas OK", checked, "flows", len(data["flows"]))

    page.locator(".ecosystem").screenshot(path=OUT / f"{name}-ekosistem-data.png")
    assert page.get_by_text("tercetang otomatis", exact=False).count() >= 1
    print(name, "feed aliran tampil OK")
    # Scan utang + stok untuk Usaha, STNK untuk Warga, obat untuk Sehat
    scan(page, "Contoh Buku Utang"); page.wait_for_selector("text=Pengingat sudah dibuat otomatis")
    scan(page, "Contoh STNK"); page.wait_for_selector("text=Pengingat sudah dibuat otomatis")
    # Nota lagi sesudah stok: item nota mencentang kulakan Usaha (anti-dobel nota sama,
    # jadi bukti rantai dicek dari aliran berantai yang sudah tercatat)
    data2 = page.evaluate("""() => ({
      flows: JSON.parse(localStorage.getItem('ps-flows') || '[]'),
      reminders: JSON.parse(localStorage.getItem('ps-reminders') || '[]') })""")
    chains = [f for f in data2["flows"] if f.get("depth") == 2]
    assert any(f["from"] == "warga" and f["to"] == "dompet" for f in chains), chains
    assert any(f["from"] == "usaha" and f["to"] == "dompet" for f in chains), chains
    assert any(f["from"] == "dompet" and f["to"] == "keluarga" for f in chains), chains
    assert any(r["mode"] == "arsip" for r in data2["reminders"]), data2["reminders"]
    print(name, "aliran berantai + Warga OK", len(chains), "rantai")
    # Wawasan gabungan tampil dari data nyata + saring aliran per sub-projek
    page.evaluate("document.querySelector('.eco-insights')?.scrollIntoView()"); page.wait_for_timeout(400)
    assert page.get_by_text("Wawasan gabungan", exact=False).count() >= 1
    assert page.get_by_text("Posisi uang gabungan", exact=False).count() >= 1
    assert page.get_by_text("Dokumen penting Warga terpantau", exact=False).count() >= 1
    page.locator(".eco-insights").screenshot(path=OUT / f"{name}-wawasan.png")
    page.get_by_role("button", name="Warga", exact=True).first.click(); page.wait_for_timeout(400)
    assert page.get_by_text("aliran berantai", exact=False).count() >= 1
    page.locator(".eco-feed").screenshot(path=OUT / f"{name}-aliran-warga.png")
    page.get_by_role("button", name="Semua", exact=True).first.click(); page.wait_for_timeout(300)
    print(name, "wawasan + saring aliran OK")
    scan(page, "Contoh Obat"); page.wait_for_selector("text=Satu pemeriksaan keamanan")
    page.get_by_label("Saya sudah memeriksa dosis tertulis pada kemasan asli.").check()
    page.wait_for_selector("text=Pengingat sudah dibuat otomatis")

    # Ruang tiap sub-projek
    for room, expect in [("Usaha", "Piutang belum dibayar"), ("Dompet", "piutang dari Usaha"),
                         ("Sehat", "pengingat obat aktif"), ("Keluarga", "belanja tercetang"),
                         ("Warga", "dokumen penting terpantau"), ("Baca", "aliran data tercatat")]:
        page.evaluate("scrollTo(0,0)"); page.wait_for_timeout(250)
        page.get_by_role("button", name=f"Masuk Ruang {room}", exact=True).click()
        page.wait_for_selector(f"text=Ruang sub-projek")
        page.wait_for_timeout(450)
        assert page.get_by_text(expect, exact=False).count() >= 1, (room, expect)
        assert page.get_by_text("Aliran data", exact=False).count() >= 1
        assert page.get_by_text("Terhubung dengan", exact=False).count() >= 1
        overflow(page, name, f"ruang-{room.lower()}")
        page.screenshot(path=OUT / f"{name}-ruang-{room.lower()}.png")
        print(name, "ruang", room, "OK")
        page.get_by_role("button", name="← Kembali ke Baca").click(); page.wait_for_timeout(350)

    # Ronde 23: Rencana Prioritas — terurut skor, alasan terbuka, tunda persisten, selesai
    page.evaluate("document.querySelector('.eco-plan')?.scrollIntoView()"); page.wait_for_timeout(450)
    assert page.locator(".eco-map").count() == 0 and page.locator(".eco-node").count() == 0
    scores = page.evaluate("Array.from(document.querySelectorAll('.eco-action .eco-score b')).map(e => Number(e.textContent))")
    assert len(scores) >= 3, scores
    assert scores == sorted(scores, reverse=True), f"skor tidak terurut menurun: {scores}"
    assert page.locator(".eco-reasons em").count() >= len(scores), "alasan skor tidak tampil"
    assert page.get_by_text("uang terkait", exact=False).count() >= 1
    page.locator(".eco-plan").screenshot(path=OUT / f"{name}-rencana-prioritas.png")
    print(name, "rencana terurut skor OK", scores)
    # Tunda aksi pertama: hilang dari daftar, tersimpan, tetap hilang sesudah reload
    first_title = page.locator(".eco-action strong").first.inner_text()
    page.locator(".eco-action").first.get_by_role("button", name="Tunda Besok").click()
    page.wait_for_timeout(500)
    assert page.get_by_text("ditunda sampai besok", exact=False).count() >= 1
    snooze = page.evaluate("JSON.parse(localStorage.getItem('ps-action-snooze') || '{}')")
    assert len(snooze) >= 1, snooze
    page.reload(wait_until="networkidle"); page.wait_for_timeout(600)
    page.evaluate("document.querySelector('.eco-plan')?.scrollIntoView()"); page.wait_for_timeout(400)
    assert page.locator(".eco-action strong", has_text=first_title).count() == 0, "aksi ditunda muncul lagi sesudah reload"
    print(name, "tunda persisten OK", first_title, snooze)
    # Tampilkan yang ditunda lalu batalkan tunda
    page.get_by_role("button", name="Tampilkan yang Ditunda", exact=False).click(); page.wait_for_timeout(400)
    assert page.locator(".eco-action strong", has_text=first_title).count() >= 1
    page.locator(".eco-action", has_text=first_title).first.get_by_role("button", name="Batalkan Tunda").click()
    page.wait_for_timeout(500)
    assert page.evaluate("Object.keys(JSON.parse(localStorage.getItem('ps-action-snooze') || '{}')).length") == 0
    print(name, "batalkan tunda OK")
    # Selesai dari panel menandai pengingat selesai
    done_btn = page.locator(".eco-action").first.get_by_role("button", name="Selesai")
    if done_btn.count():
        before = page.evaluate("JSON.parse(localStorage.getItem('ps-reminders') || '[]').filter(r => r.done).length")
        done_btn.click(); page.wait_for_timeout(600)
        after = page.evaluate("JSON.parse(localStorage.getItem('ps-reminders') || '[]').filter(r => r.done).length")
        assert after == before + 1, (before, after)
        print(name, "selesai dari panel OK", before, "->", after)
    # Buka ruang dari aksi rencana
    page.evaluate("document.querySelector('.eco-plan')?.scrollIntoView()"); page.wait_for_timeout(350)
    page.locator(".eco-action").first.get_by_role("button", name="Buka Ruang", exact=False).click()
    page.wait_for_selector("text=Ruang sub-projek"); page.wait_for_timeout(400)
    page.screenshot(path=OUT / f"{name}-ekosistem-viewport.png")
    overflow(page, name, "rencana-buka-ruang")
    print(name, "buka ruang dari rencana OK")
    browser.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        run(pw, "desktop", {"width": 1280, "height": 900})
        run(pw, "mobile", {"width": 390, "height": 844})
    print("audit ekosistem selesai")
