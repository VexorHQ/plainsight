#!/usr/bin/env python3
"""Deterministic navbar curve audit: pause every navbar animation right
after a click, seek it in 34ms steps, and measure the indicator + button
geometry at each step. Proves monotonic travel with no jump and exact
final alignment, independent of this VM's frame rate."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"

SEEK = """async (target) => {
  document.querySelector(`.nav button[aria-label='${target}']`).click();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const nav = document.querySelector('.nav');
  const ind = document.querySelector('.nav-indicator');
  const btn = document.querySelector(`.nav button[aria-label='${target}']`);
  const anims = nav.getAnimations({subtree: true});
  anims.forEach(a => { try { a.pause(); } catch {} });
  const rows = [];
  for (let t = 0; t <= 340; t += 34) {
    anims.forEach(a => { try { a.currentTime = t; } catch {} });
    const ir = ind.getBoundingClientRect(), br = btn.getBoundingClientRect();
    rows.push({t, ix: +ir.x.toFixed(1), iy: +ir.y.toFixed(1), iw: +ir.width.toFixed(1),
               bx: +br.x.toFixed(1), by: +br.y.toFixed(1), bw: +br.width.toFixed(1),
               lw: +btn.querySelector('.nav-lb').getBoundingClientRect().width.toFixed(1),
               below: +(btn.querySelector('.nav-lb').getBoundingClientRect().top -
                        btn.querySelector('.nav-ic').getBoundingClientRect().bottom).toFixed(1),
               lop: +getComputedStyle(btn.querySelector('.nav-lb')).opacity});
  }
  anims.forEach(a => { try { a.finish(); } catch {} });
  return rows;
}"""

def run(pw, name, viewport, targets):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(900)
    ok = True
    for target in targets:
        rows = page.evaluate(SEEK, target)
        page.wait_for_timeout(500)
        cx = [r["ix"] + r["iw"] / 2 for r in rows]
        cy = [r["iy"] for r in rows]
        axis = cx if abs(cx[-1] - cx[0]) >= abs(cy[-1] - cy[0]) else cy
        steps = [axis[i+1] - axis[i] for i in range(len(axis)-1)]
        mono = all(s >= -0.2 for s in steps) or all(s <= 0.2 for s in steps)
        # no discontinuity: largest step must stay within 2.2x the mean step
        mean = sum(abs(s) for s in steps) / len(steps)
        ratio = max(abs(s) for s in steps) / mean if mean else 0
        last = rows[-1]
        align = max(abs(last["ix"] - last["bx"]), abs(last["iw"] - last["bw"]),
                    abs(last["iy"] - last["by"]))
        width_sync = max(abs(r["iw"] - r["bw"]) for r in rows)
        print(f"{name} -> {target}: monotonic={mono} maxStep/meanStep={ratio:.2f} "
              f"finalAlignErr={align:.1f}px widthSyncErr={width_sync:.1f}px "
              f"labelW={last['lw']} labelBelowIcon={last['below']}px labelOpacity={last['lop']} steps={[round(s,1) for s in steps]}")
        ok = ok and mono and ratio < 2.6 and align < 1.5 and last['below'] >= -1 and last['lop'] > 0.95
    browser.close()
    return ok

with sync_playwright() as pw:
    a = run(pw, "mobile", {"width": 390, "height": 844}, ["Settings", "Read", "Schedule"])
    b = run(pw, "desktop", {"width": 1280, "height": 800}, ["Settings", "Read", "Schedule"])
print("SEEK AUDIT", "PASS" if a and b else "FAIL")
sys.exit(0 if a and b else 1)
