#!/usr/bin/env python3
"""Round 33 audit: per-item animation inventory on every page + icon
stroke-draw proof (click replays icondraw, active tab icon draws, reduced
motion leaves icons fully formed)."""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
NAV = ["Read", "Records", "History", "Schedule", "Settings"]
INV = """() => {
  const targets = new Set();
  for (const a of document.getAnimations({subtree:true})) {
    const t = a.effect && a.effect.target; if (t) targets.add(t);
  }
  const hasAnim = el => {
    if (targets.has(el)) return true;
    for (const d of el.querySelectorAll('*')) if (targets.has(d)) return true;
    if (getComputedStyle(el).animationName !== 'none') return true;
    for (const ps of ['::before','::after']) {
      const p = getComputedStyle(el, ps);
      if (p.animationName && p.animationName !== 'none') return true;
    }
    return false;
  };
  const hasTrans = el => { const cs = getComputedStyle(el);
    return cs.transitionProperty !== 'none' && parseFloat(cs.transitionDuration) > 0; };
  const sel = 'button,a,input,select,textarea,details,summary,label,' +
    '[class*="card"],[class*="row"],[class*="chip"],[class*="badge"],' +
    '[class*="insight"],[class*="glance"] > *,[class*="eco-metrics"] > *,' +
    '[class*="bar-label"],[class*="lead"],[class*="note"]';
  const seen = new Map();
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) continue;
    const cls = (typeof el.className === 'string' ? el.className : '').trim()
      .split(/\\s+/).filter(Boolean).slice(0,2).join('.');
    const key = el.tagName.toLowerCase() + (cls ? '.' + cls : '');
    if (!seen.has(key)) seen.set(key, {key, n:0, anim:0, trans:0});
    const e = seen.get(key); e.n++;
    if (hasAnim(el)) e.anim++;
    if (hasTrans(el)) e.trans++;
  }
  const items = [...seen.values()];
  return {items, total: items.length,
          covered: items.filter(e => e.anim + e.trans > 0).length,
          zero: items.filter(e => e.anim + e.trans === 0).map(e => e.key)};
}"""
DRAW = """(label) => {
  const btn = document.querySelector(`.nav button[aria-label='${label}']`);
  const geo = [...btn.querySelectorAll('svg path, svg circle, svg rect')];
  return geo.map(g => ({name: getComputedStyle(g).animationName,
                        dash: getComputedStyle(g).strokeDasharray,
                        pathLength: g.getAttribute('pathLength')}));
}"""

def seed(page):
    page.evaluate("""() => { localStorage.clear();
      localStorage.setItem('ps-expenses', JSON.stringify([
        {id:2,date:'2026-12-23',store:'Sample Store',total:47000,source:'manual-fallback',
         items:[{name:'Bath soap',price:12000}]}]));
      localStorage.setItem('ps-reminders', JSON.stringify([]));
      localStorage.setItem('ps-history', JSON.stringify([])); }""")

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, vp in [("mobile", {"width":390,"height":844}),
                     ("desktop", {"width":1280,"height":900})]:
        p = b.new_page(viewport=vp)
        p.goto(URL, wait_until="networkidle"); seed(p)
        p.reload(wait_until="networkidle"); p.wait_for_timeout(600)
        # populate result/history/schedule/records with samples
        for chip in ["Sample Receipt", "Sample Document", "Sample Medicine"]:
            p.locator(".nav button[aria-label='Read']").click(); p.wait_for_timeout(450)
            p.get_by_role("button", name=chip, exact=True).click()
            p.wait_for_selector("text=Simple explanation", timeout=8000)
            p.wait_for_timeout(700)
        print(name, "result", p.evaluate(INV))
        for label in NAV:
            p.locator(f".nav button[aria-label='{label}']").click()
            p.wait_for_timeout(220)
            inv = p.evaluate(INV)
            print(name, label, "items", inv["total"], "covered", inv["covered"],
                  "zero", inv["zero"])
            assert inv["covered"] >= inv["total"] - 2, (name, label, inv)
            p.wait_for_timeout(800)
            ov = p.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert ov == 0, (name, label, ov)
            p.screenshot(path=OUT / f"ronde33-{name}-{label.lower()}.png", full_page=True)
        # icon draw: clicking a tab replays icondraw on its icon strokes
        p.locator(".nav button[aria-label='History']").click()
        p.wait_for_timeout(120)
        draw = p.evaluate(DRAW, "History")
        print(name, "icon-draw on click", draw)
        assert draw and all(d["pathLength"] == "1" for d in draw), draw
        assert any(d["name"] == "icondraw" for d in draw), draw
        p.screenshot(path=OUT / f"ronde33-{name}-icon-draw.png")
        # chip click draws too
        p.locator(".nav button[aria-label='Read']").click(); p.wait_for_timeout(700)
        p.get_by_role("button", name="Sample Letter", exact=True).click()
        p.wait_for_timeout(120)
        chip = p.evaluate("""() => {
          const c = [...document.querySelectorAll('.chip.on svg path, .chip.on svg circle')];
          return c.map(g => getComputedStyle(g).animationName); }""")
        print(name, "chip icon-draw", chip)
        assert chip and all(n == "icondraw" for n in chip), chip
        # reduced motion: no draw, icon fully formed
        p.evaluate("localStorage.setItem('ps-reduce-motion','true')")
        p.reload(wait_until="networkidle"); p.wait_for_timeout(600)
        p.locator(".nav button[aria-label='Records']").click(); p.wait_for_timeout(150)
        rm = p.evaluate(DRAW, "Records")
        print(name, "reduced-motion icon", rm)
        assert all(d["name"] != "icondraw" for d in rm), rm
        p.close()
    b.close()
print("audit items done")
