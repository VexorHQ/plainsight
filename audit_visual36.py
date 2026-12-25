#!/usr/bin/env python3
"""Ronde 36 visual audit: every page/room/dialog, light+dark, mobile+desktop.
Automated checks: horizontal overflow, clipped text, elements escaping viewport,
overlapping interactive elements, invisible-but-space-taking blocks (opacity 0),
tiny touch targets, low contrast text, stuck-together number+label text.
Screenshots: viewport (not fullpage) per page + fullpage for Read."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
TAG = sys.argv[1] if len(sys.argv) > 1 else "ronde36-before"
URL = "http://127.0.0.1:4173/"

CHECK_JS = r"""() => {
  const vw = innerWidth, vh = innerHeight;
  const out = {overflowX: document.documentElement.scrollWidth - vw, clipped: [], escaped: [],
               invisible: [], tiny: [], lowContrast: [], stuck: [], overlaps: []};
  const vis = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
  const label = el => (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName)
    + ' "' + (el.innerText || el.value || '').trim().slice(0, 40).replace(/\n/g, ' ') + '"';
  const els = [...document.querySelectorAll('body *')].filter(vis);
  for (const el of els) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    // clipped text inside fixed-height / hidden-overflow boxes
    if ((s.overflow === 'hidden' || s.overflowY === 'hidden') && el.scrollHeight > el.clientHeight + 4
        && el.children.length === 0 && (el.innerText || '').trim())
      out.clipped.push(label(el) + ` scrollH ${el.scrollHeight} > clientH ${el.clientHeight}`);
    if (s.overflowX === 'hidden' && el.scrollWidth > el.clientWidth + 4 && el.children.length === 0
        && (el.innerText || '').trim())
      out.clipped.push(label(el) + ` scrollW ${el.scrollWidth} > clientW ${el.clientWidth}`);
    // escaping viewport horizontally (in document flow, not fixed decorative)
    if (s.position !== 'fixed' && s.position !== 'absolute' && (r.right > vw + 2 || r.left < -2))
      out.escaped.push(label(el) + ` left ${Math.round(r.left)} right ${Math.round(r.right)} vw ${vw}`);
    // space-taking but invisible
    if (+s.opacity === 0 && r.height > 40 && r.width > 80 && s.position !== 'fixed')
      out.invisible.push(label(el) + ` ${Math.round(r.width)}x${Math.round(r.height)} opacity 0`);
    // tiny touch targets
    if ((el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT' || el.tagName === 'SELECT')
        && (r.height < 40 || r.width < 40) && s.position !== 'fixed')
      out.tiny.push(label(el) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  // stuck number+label: digit immediately followed by lowercase letter in rendered text nodes
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; const seen = new Set();
  while (n = walker.nextNode()) {
    const t = n.textContent;
    const m = t.match(/\d[a-z]{3,}/g);
    if (m) for (const x of m) if (!seen.has(x)) { seen.add(x);
      out.stuck.push('"' + x + '" in "' + t.trim().slice(0, 60) + '"'); }
  }
  // contrast of leaf text vs nearest opaque background
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b; };
  const parse = s => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : null; };
  for (const el of els) {
    if (el.children.length || !(el.innerText || '').trim()) continue;
    const s = getComputedStyle(el), fg = parse(s.color);
    if (!fg || fg.length < 3) continue;
    let bg = null, p = el;
    while (p && !bg) { const b = parse(getComputedStyle(p).backgroundColor);
      if (b && (b.length < 4 || b[3] > .85)) bg = b; p = p.parentElement; }
    if (!bg) continue;
    const ratio = (Math.max(lum(fg), lum(bg)) + .05) / (Math.min(lum(fg), lum(bg)) + .05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5))
      out.lowContrast.push(label(el) + ` ratio ${ratio.toFixed(2)} size ${s.fontSize}`);
  }
  // overlapping interactive elements (centres inside another interactive)
  const inter = els.filter(el => ['BUTTON', 'A', 'INPUT', 'SELECT'].includes(el.tagName));
  for (let i = 0; i < inter.length; i++) for (let j = i + 1; j < inter.length; j++) {
    const a = inter[i].getBoundingClientRect(), b = inter[j].getBoundingClientRect();
    if (inter[i].contains(inter[j]) || inter[j].contains(inter[i])) continue;
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 8 && oy > 8) out.overlaps.push(label(inter[i]) + ' X ' + label(inter[j])
      + ` overlap ${Math.round(ox)}x${Math.round(oy)}`);
  }
  for (const k of Object.keys(out)) if (Array.isArray(out[k])) out[k] = [...new Set(out[k])].slice(0, 25);
  return out;
}"""

def seed(page, theme):
    page.evaluate("""theme => {
      localStorage.clear();
      localStorage.setItem('ps-theme', JSON.stringify(theme));
    }""", theme)

def shot(page, name):
    page.wait_for_timeout(650)
    page.screenshot(path=str(OUT / f"{TAG}-{name}.png"))

def check(page, name, results):
    page.wait_for_timeout(400)
    r = page.evaluate(CHECK_JS)
    results[name] = r
    bad = {k: v for k, v in r.items() if (v if isinstance(v, list) else v)}
    print(name, json.dumps(bad, ensure_ascii=False)[:1500] if bad else "OK")

def run(pw, device, viewport, theme, results):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(URL)
    seed(page, theme)
    page.reload(); page.wait_for_timeout(900)
    base = f"{device}-{theme}"
    # Read empty state, then scan receipt + medicine for result states
    shot(page, f"{base}-read-top"); check(page, f"{base}-read-top", results)
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(800)
    shot(page, f"{base}-read-bottom"); check(page, f"{base}-read-bottom", results)
    page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(300)
    page.get_by_role("button", name="Sample Receipt", exact=True).click()
    page.wait_for_selector("text=Simple explanation", timeout=8000)
    page.evaluate("document.querySelector('.result, .explain, main')?.scrollIntoView()")
    page.wait_for_timeout(600)
    shot(page, f"{base}-result-receipt"); check(page, f"{base}-result-receipt", results)
    page.get_by_role("button", name="Sample Medicine", exact=True).click()
    page.wait_for_timeout(900)
    page.evaluate("window.scrollTo(0, document.body.scrollHeight * 0.45)")
    page.wait_for_timeout(500)
    shot(page, f"{base}-result-medicine"); check(page, f"{base}-result-medicine", results)
    # ecosystem rooms
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    page.wait_for_timeout(900)
    shot(page, f"{base}-ecosystem"); check(page, f"{base}-ecosystem", results)
    for room in ["Wallet", "Health", "Family", "Business", "Civic", "Learn", "Read"]:
        btn = page.locator(f".eco-card:has-text('PlainSight {room}')").first
        if btn.count():
            btn.scroll_into_view_if_needed(); page.wait_for_timeout(500)
            btn.click(); page.wait_for_timeout(800)
            shot(page, f"{base}-room-{room.lower()}")
            check(page, f"{base}-room-{room.lower()}", results)
            back = page.get_by_role("button", name="Back to Read").first
            if back.count(): back.click(); page.wait_for_timeout(600)
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            page.wait_for_timeout(700)
    for tab in ["Records", "History", "Schedule", "Settings"]:
        page.locator(f".nav button[aria-label='{tab}']").click()
        page.wait_for_timeout(800)
        shot(page, f"{base}-{tab.lower()}-top")
        check(page, f"{base}-{tab.lower()}-top", results)
        page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
        page.wait_for_timeout(700)
        shot(page, f"{base}-{tab.lower()}-bottom")
        check(page, f"{base}-{tab.lower()}-bottom", results)
        page.evaluate("window.scrollTo(0,0)")
    # search palette dialog
    page.locator(".nav button[aria-label='Records']").click(); page.wait_for_timeout(600)
    search = page.get_by_role("button", name="Search all your records").first
    if search.count():
        search.click(); page.wait_for_timeout(700)
        shot(page, f"{base}-dialog-search"); check(page, f"{base}-dialog-search", results)
        page.keyboard.press("Escape"); page.wait_for_timeout(400)
    print(base, "console errors:", errors[:5])
    results[base + "-console"] = errors[:10]
    browser.close()

def main():
    results = {}
    with sync_playwright() as pw:
        run(pw, "mobile", {"width": 390, "height": 844}, "light", results)
        run(pw, "mobile", {"width": 390, "height": 844}, "dark", results)
        run(pw, "desktop", {"width": 1280, "height": 900}, "light", results)
        run(pw, "desktop", {"width": 1280, "height": 900}, "dark", results)
    (ROOT / f"{TAG}-report.json").write_text(json.dumps(results, indent=1, ensure_ascii=False))
    print("report", f"{TAG}-report.json")

if __name__ == "__main__":
    main()
