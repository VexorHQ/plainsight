/* BorderTrail — adapted from motion-primitives (ibelick, MIT):
   a light travelling around the scan-stage edge. Round 37: pure CSS
   offset-path animation instead of motion/react, so this
   component adds nothing to the initial bundle. Reduced motion is
   honoured by the .reduce-motion / prefers-reduced-motion CSS rules
   that hide .border-trail entirely. */
export function BorderTrail({ size = 72 }) {
  return (
    <span className="border-trail" aria-hidden="true">
      <span
        className="border-trail-dot"
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)` }}
      />
    </span>
  )
}
