#!/usr/bin/env python3
"""Complex-animation inventory: per page, count running animations and
distinct keyframe names; verify reduced-motion kills them."""
import sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
NAV = ["Read", "Records", "History", "Schedule", "Settings"]
INV = """() => {
  const anims = document.getAnimations({subtree: true});
  const names = [...new Set(anims.map(a => a.animationName).filter(Boolean))];
  const transitions = anims.filter(a => a.transitionProperty).length;
  return {running: anims.length, keyframes: names, transitions};
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={"width": 390, "height": 844})
    p.goto(URL, wait_until="networkidle"); p.wait_for_timeout(700)
    for label in NAV:
        p.locator(f".nav button[aria-label='{label}']").click()
        p.wait_for_timeout(180)  # mid-entrance: stagger should be running
        print("mobile", label, p.evaluate(INV))
        p.wait_for_timeout(700)
    # ecosystem + room
    p.locator(".nav button[aria-label='Read']").click(); p.wait_for_timeout(800)
    p.evaluate("document.querySelector('.ecosystem')?.scrollIntoView()"); p.wait_for_timeout(400)
    print("mobile Ecosystem", p.evaluate(INV))
    p.screenshot(path="screenshots/ronde29-mobile-anim-ecosystem.png")
    # reduced motion via in-app setting
    p.evaluate("localStorage.setItem('ps-reduce-motion', 'true')")
    p.reload(wait_until="networkidle"); p.wait_for_timeout(700)
    p.locator(".nav button[aria-label='Records']").click(); p.wait_for_timeout(200)
    print("reduced-motion Records", p.evaluate(INV))
    b.close()
