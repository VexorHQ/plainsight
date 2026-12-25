#!/usr/bin/env python3
"""Round 35 audit: the 'Fictional sample' stamp must be fully visible.

For every sample chip, on mobile and desktop: the stamp rect must lie
fully inside the scanner stage (clear of the 15px brass hairline frame),
must not intersect any corner bracket rect, must not overlap the sample
heading, and its text must not be clipped. Screenshots of the stage are
saved for both viewports.
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"

MEASURE = """() => {
  const tag = document.querySelector('.demo-tag');
  const stage = document.querySelector('.stage');
  const head = document.querySelector('.labelcard .lab-head');
  if (!tag || !stage || !head) return null;
  const r = e => { const b = e.getBoundingClientRect();
    return {left:b.left, top:b.top, right:b.right, bottom:b.bottom,
            width:b.width, height:b.height}; };
  const t = r(tag), s = r(stage), h = r(head);
  // Painted bracket arms only (11px L-shape), not the 56px bounding box.
  const corners = [...document.querySelectorAll('.stage .corner')].flatMap(e => {
    const c = r(e), cl = e.className;
    const horiz = {left:c.left, right:c.right,
      top: cl.includes('bl')||cl.includes('br') ? c.bottom-11 : c.top,
      bottom: cl.includes('bl')||cl.includes('br') ? c.bottom : c.top+11};
    const vert = {top:c.top, bottom:c.bottom,
      left: cl.includes('tr')||cl.includes('br') ? c.right-11 : c.left,
      right: cl.includes('tr')||cl.includes('br') ? c.right : c.left+11};
    return [horiz, vert];
  });
  const hit = (a, b) => a.left < b.right && a.right > b.left &&
                        a.top < b.bottom && a.bottom > b.top;
  return {
    text: tag.textContent.trim(),
    tag: t, stage: s, head: h,
    insideFrame: t.left >= s.left + 16 && t.top >= s.top + 16 &&
                 t.right <= s.right - 16 && t.bottom <= s.bottom - 16,
    cornerHits: corners.filter(c => hit(t, c)).length,
    headHit: hit(t, h),
    textClipped: tag.scrollWidth > tag.clientWidth + 1 ||
                 tag.scrollHeight > tag.clientHeight + 1,
    overflow: document.documentElement.scrollWidth - innerWidth,
  };
}"""

def run(pw, name, viewport):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(500)
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle"); page.wait_for_timeout(500)
    chips = page.locator(".chips.examples .chip")
    labels = [chips.nth(i).inner_text().strip() for i in range(chips.count())]
    print(name, "samples", len(labels))
    worst = None
    for i, label in enumerate(labels):
        chips.nth(i).click()
        page.wait_for_selector(".demo-tag", timeout=8000)
        page.wait_for_timeout(700)  # label-in animation settled
        m = page.evaluate(MEASURE)
        assert m and m["text"] == "Fictional sample", (label, m)
        assert m["insideFrame"], (label, m)
        assert m["cornerHits"] == 0, (label, m)
        assert not m["headHit"], (label, m)
        assert not m["textClipped"], (label, m)
        assert m["overflow"] == 0, (label, m)
        gap_top = round(m["tag"]["top"] - m["stage"]["top"], 1)
        gap_right = round(m["stage"]["right"] - m["tag"]["right"], 1)
        if worst is None or gap_top < worst[0]:
            worst = (gap_top, gap_right, label)
        if i == 0:
            page.locator(".stage").screenshot(
                path=OUT / f"ronde35-{name}-fictional-sample.png")
    print(name, "all", len(labels), "samples: stamp inside frame,",
          "0 corner hits, no heading overlap, text unclipped;",
          "tightest gaps top/right px:", worst)
    browser.close()

with sync_playwright() as pw:
    run(pw, "mobile", {"width": 390, "height": 844})
    run(pw, "desktop", {"width": 1280, "height": 900})
print("AUDIT TAG35 PASS")
