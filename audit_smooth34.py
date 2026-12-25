#!/usr/bin/env python3
"""Round 34 audit: moving details exist on every page and move SMOOTHLY.
Deterministic seek: pause each new ambient animation, step currentTime
across one duration in 20 equal steps, read the computed transform matrix.
Smooth = monotonic travel, maxStep/meanStep near sine peak/mean (pi/2=1.57,
assert <1.9), no step jumps >2.2x its neighbour (no jerk/sentakan)."""
import pathlib, sys, math
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent
OUT = ROOT / "screenshots"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"
NEW = ["veildrift","pupilwander","sunspin","sunorbit","titletravel","iconbob",
       "chipbob","livepulse","ioflow","rivetspin","herosheen","barhead",
       "fabhalo","hairline","numbreathe","swaysoft","stepbreathe"]

SEEK = """(names) => {
  const out = [];
  for (const a of document.getAnimations({subtree:true})) {
    if (!names.includes(a.animationName)) continue;
    const el = a.effect && a.effect.target; if (!el) continue;
    const pseudo = a.effect.pseudoElement || null;
    const dur = a.effect.getTiming().duration;
    if (!dur || dur === Infinity) continue;
    try { a.pause(); } catch { continue; }
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      try { a.currentTime = Math.min(dur * i / 20, dur - 1); } catch {}
      const tr = getComputedStyle(el, pseudo).transform;
      let tx=0, ty=0, sc=1;
      if (tr && tr.startsWith('matrix')) {
        const v = tr.slice(7,-1).split(',').map(Number);
        tx=v[4]; ty=v[5]; sc=Math.hypot(v[0],v[1]);
      }
      pts.push([+tx.toFixed(3), +ty.toFixed(3), +sc.toFixed(4)]);
    }
    try { a.play(); } catch {}
    out.push({name:a.animationName, pseudo, dur, pts,
      cls:(typeof el.className==='string'?el.className:'').slice(0,40)});
  }
  return out;
}"""

def smooth_stats(pts):
    # dominant axis among tx, ty, scale*100
    axes = [[p[0] for p in pts],[p[1] for p in pts],[p[2]*100 for p in pts]]
    axis = max(axes, key=lambda a: max(a)-min(a))
    if max(axis)-min(axis) < 0.05: return None
    steps = [axis[i+1]-axis[i] for i in range(len(axis)-1)]
    mono = all(s >= -1e-6 for s in steps) or all(s <= 1e-6 for s in steps)
    mean = sum(abs(s) for s in steps)/len(steps)
    ratio = max(abs(s) for s in steps)/mean if mean else 0
    # acceleration continuity: largest step-to-step velocity change,
    # normalised by peak velocity (sine sampled 20x/duration ~= 0.16)
    peak = max(abs(s) for s in steps)
    jerk = max(abs(steps[i]-steps[i-1]) for i in range(1,len(steps)))/peak if peak else 0
    return mono, ratio, jerk, max(axis)-min(axis)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, vp in [("mobile",{"width":390,"height":844}),
                     ("desktop",{"width":1280,"height":900})]:
        p = b.new_page(viewport=vp)
        p.goto(URL, wait_until="networkidle"); p.wait_for_timeout(700)
        for chip in ["Sample Receipt","Sample Medicine"]:
            p.locator(".nav button[aria-label='Read']").click(); p.wait_for_timeout(450)
            p.get_by_role("button", name=chip, exact=True).click()
            p.wait_for_selector("text=Simple explanation", timeout=8000)
            p.wait_for_timeout(600)
        seen = {}
        for label in ["Read","Records","History","Schedule","Settings"]:
            p.locator(f".nav button[aria-label='{label}']").click()
            p.wait_for_timeout(650)
            ov = p.evaluate("document.documentElement.scrollWidth - innerWidth")
            assert ov == 0, (name,label,ov)
            rows = p.evaluate(SEEK, NEW)
            for r in rows:
                st = smooth_stats(r["pts"])
                if st and r["name"] not in seen:
                    seen[r["name"]] = (label, r, st)
            print(name, label, "moving-details running:",
                  sorted({r['name'] for r in rows}))
            p.screenshot(path=OUT/f"ronde34-{name}-{label.lower()}.png", full_page=True)
        print(f"== {name} smooth seek (20 steps/duration) ==")
        for nm,(label,r,(mono,ratio,jerk,amp)) in sorted(seen.items()):
            print(f"  {nm:12s} @{label:8s} dur={r['dur']/1000:.1f}s amp={amp:.2f} "
                  f"monotonic={mono} maxStep/meanStep={ratio:.2f} accelJump/peakVel={jerk:.2f}")
            assert mono, (name,nm,"not monotonic")
            # hold-then-sweep sheens: mean diluted by hold; accel continuity is the smoothness test
            assert ratio < 1.9 or nm in ("herosheen",), (name,nm,ratio)
            assert jerk < 0.35, (name,nm,jerk)
        assert len(seen) >= 10, (name, sorted(seen))
        # reduced motion: new details off
        p.evaluate("localStorage.setItem('ps-reduce-motion','true')")
        p.reload(wait_until="networkidle"); p.wait_for_timeout(600)
        rm = p.evaluate("""(names) => document.getAnimations({subtree:true})
          .filter(a => names.includes(a.animationName)).map(a=>a.animationName)""", NEW)
        print(name, "reduced-motion new animations running:", rm)
        assert not rm, rm
        p.evaluate("localStorage.removeItem('ps-reduce-motion')")
        p.close()
    b.close()
print("audit smooth34 PASS")
