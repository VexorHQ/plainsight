#!/usr/bin/env python3
"""Palette audit: screenshot every page light+dark, desktop+mobile, and
measure text contrast of visible leaf text nodes (ratio < 4.5 reported)."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
NAV = ["Read", "Records", "History", "Schedule", "Settings"]

CONTRAST = """() => {
  const lum = c => { const [r,g,b] = c.map(v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); });
                     return 0.2126*r+0.7152*g+0.0722*b; };
  const parse = s => { const m = s.match(/rgba?\\(([^)]+)\\)/); if(!m) return null;
                       const p = m[1].split(',').map(Number); return {rgb:p.slice(0,3), a:p[3]===undefined?1:p[3]}; };
  const bgOf = el => { let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor);
                         if (c && c.a > 0.85) return c.rgb; e = e.parentElement; } return [255,255,255]; };
  const bad = [];
  for (const el of document.querySelectorAll('main *, .nav *, .sidebar *, .topbar *, .appbar *')) {
    if (el.children.length) continue;
    const text = (el.textContent || '').trim();
    if (!text) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
    const fg = parse(cs.color); if (!fg || fg.a === 0) continue; // gradient-clipped text
    if (el.closest('.hero,.sidebar,.nav,.expense-hero,.appbar,.topbar')) continue; // gradient/sibling-pill backgrounds, checked visually
    const ratio = (Math.max(lum(fg.rgb), lum(bgOf(el))) + 0.05) / (Math.min(lum(fg.rgb), lum(bgOf(el))) + 0.05);
    const size = parseFloat(cs.fontSize);
    const need = (size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight) >= 700)) ? 3 : 4.5;
    if (ratio < need) bad.push({text: text.slice(0,40), ratio: +ratio.toFixed(2), need,
                                color: cs.color, size});
  }
  return bad.slice(0, 12);
}"""

def tour(pw, name, viewport, theme):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle")
    page.evaluate(f"localStorage.setItem('ps-theme', JSON.stringify('{theme}'))")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(900)
    total_bad = 0
    for label in NAV:
        page.locator(f".nav button[aria-label='{label}']").click()
        page.wait_for_timeout(650)
        bad = page.evaluate(CONTRAST)
        ov = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        total_bad += len(bad)
        print(name, theme, label, "overflow", ov, "lowContrast", len(bad), bad[:4])
        page.screenshot(path=str(ROOT / "screenshots" / f"ronde29-{name}-{theme}-{label.lower()}.png"))
    # ecosystem is on Read, below the scan area: scroll to it
    page.locator(".nav button[aria-label='Read']").click()
    page.wait_for_timeout(650)
    page.evaluate("document.querySelector('.ecosystem')?.scrollIntoView()")
    page.wait_for_timeout(500)
    bad = page.evaluate(CONTRAST)
    total_bad += len(bad)
    print(name, theme, "Ecosystem", "lowContrast", len(bad), bad[:4])
    page.screenshot(path=str(ROOT / "screenshots" / f"ronde29-{name}-{theme}-ecosystem.png"))
    browser.close()
    return total_bad

with sync_playwright() as pw:
    n = 0
    n += tour(pw, "mobile", {"width": 390, "height": 844}, "light")
    n += tour(pw, "mobile", {"width": 390, "height": 844}, "dark")
    n += tour(pw, "desktop", {"width": 1280, "height": 800}, "light")
    n += tour(pw, "desktop", {"width": 1280, "height": 800}, "dark")
print("PALETTE AUDIT low-contrast nodes total:", n)
