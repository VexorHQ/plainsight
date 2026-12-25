#!/usr/bin/env python3
"""Frame-level smoothness audit for the icon-only navbar.

For each tab switch, sample every animation frame: indicator rect, button
widths, label widths. Report frame intervals, largest per-frame jump of the
indicator, velocity sign flips (retargeting), and final indicator/button
alignment. Desktop + mobile.
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
NAV = ["Records", "Settings", "Read", "Schedule", "History", "Read"]

SAMPLER = """(target) => new Promise(resolve => {
  const frames = [];
  const ind = () => document.querySelector('.nav-indicator:not(.ghost)');
  const btns = () => [...document.querySelectorAll('.nav button')];
  let start = null;
  const tick = (t) => {
    if (start === null) start = t;
    const i = ind(), bs = btns();
    const ir = i.getBoundingClientRect();
    frames.push({
      t: Math.round((t - start) * 10) / 10,
      ix: Math.round(ir.x * 10) / 10, iy: Math.round(ir.y * 10) / 10,
      iw: Math.round(ir.width * 10) / 10, ih: Math.round(ir.height * 10) / 10,
      bw: bs.map(b => Math.round(b.getBoundingClientRect().width * 10) / 10),
      bx: bs.map(b => Math.round(b.getBoundingClientRect().x * 10) / 10),
      lw: bs.map(b => Math.round(b.querySelector('.nav-lb').getBoundingClientRect().width * 10) / 10),
    });
    if (t - start < 950) requestAnimationFrame(tick);
    else resolve(frames);
  };
  requestAnimationFrame(tick);
  document.querySelector(`.nav button[aria-label='${target}']`).click();
})"""

def analyse(name, target, frames):
    iv = [frames[i+1]["t"] - frames[i]["t"] for i in range(len(frames)-1)]
    long_frames = [round(x, 1) for x in iv if x > 25]
    dx = [frames[i+1]["ix"] - frames[i]["ix"] for i in range(len(frames)-1)]
    dw = [frames[i+1]["iw"] - frames[i]["iw"] for i in range(len(frames)-1)]
    dy = [frames[i+1]["iy"] - frames[i]["iy"] for i in range(len(frames)-1)]
    # velocity sign flips on the dominant axis while moving >0.3px/frame
    axis = dx if sum(abs(x) for x in dx) >= sum(abs(y) for y in dy) else dy
    signs = [1 if v > 0.3 else -1 for v in axis if abs(v) > 0.3]
    flips = sum(1 for i in range(1, len(signs)) if signs[i] != signs[i-1])
    # settle time: last frame where indicator still moves >0.3px
    settle = max([frames[i]["t"] for i in range(len(dx)) if abs(dx[i]) > 0.3 or abs(dw[i]) > 0.3 or abs(dy[i]) > 0.3], default=0)
    last = frames[-1]
    idx = ["Read", "Records", "History", "Schedule", "Settings"].index(target)
    align_x = round(last["ix"] - last["bx"][idx], 1)
    align_w = round(last["iw"] - last["bw"][idx], 1)
    print(f"{name} -> {target}: frames={len(frames)} long>25ms={len(long_frames)}{long_frames[:6]} "
          f"maxJumpX={max((abs(x) for x in dx), default=0):.1f}px maxJumpW={max((abs(x) for x in dw), default=0):.1f}px "
          f"maxJumpY={max((abs(y) for y in dy), default=0):.1f}px flips={flips} settle={settle:.0f}ms "
          f"finalAlign dx={align_x} dw={align_w} btnW={last['bw']} labelW={last['lw']}")
    return dict(long=len(long_frames), flips=flips, align_x=align_x, align_w=align_w,
                maxjump=max([abs(x) for x in dx+dw+dy], default=0))

def run(pw, name, viewport, shot):
    browser = pw.chromium.launch()
    page = browser.new_page(viewport=viewport)
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(900)
    results = []
    for target in NAV:
        frames = page.evaluate(SAMPLER, target)
        results.append(analyse(name, target, frames))
        page.wait_for_timeout(250)
    ov = page.evaluate("document.documentElement.scrollWidth - innerWidth")
    print(name, "overflow", ov)
    page.screenshot(path=str(ROOT / "screenshots" / shot))
    browser.close()
    return results, ov

with sync_playwright() as pw:
    mob, ov1 = run(pw, "mobile", {"width": 390, "height": 844}, "ronde29-mobile-nav.png")
    desk, ov2 = run(pw, "desktop", {"width": 1280, "height": 800}, "ronde29-desktop-nav.png")

allr = mob + desk
print("SUMMARY", json.dumps({
    "switches": len(allr),
    "total_long_frames": sum(r["long"] for r in allr),
    "total_flips": sum(r["flips"] for r in allr),
    "max_align_err": max(max(abs(r["align_x"]), abs(r["align_w"])) for r in allr),
    "overflow": [ov1, ov2],
}))
