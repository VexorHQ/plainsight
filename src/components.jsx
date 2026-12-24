import { useEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useReward } from 'react-rewards'

/* BorderTrail — diadaptasi dari motion-primitives (ibelick, MIT):
   cahaya berjalan mengelilingi tepi panggung scan. */
export function BorderTrail({ size = 72 }) {
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <span className="border-trail" aria-hidden="true">
      <motion.span
        className="border-trail-dot"
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)` }}
        animate={{ offsetDistance: ['0%', '100%'] }}
        transition={{ repeat: Infinity, duration: 6, ease: 'linear' }}
      />
    </span>
  )
}

/* AnimatedGroup — pola motion-primitives: anak masuk bertahap saat terlihat. */
export const groupVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}
export const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 26 } },
}

/* Confetti react-rewards sekali saat tindak lanjut otomatis beres. */
export function AutoReward() {
  const { reward } = useReward('ps-auto-reward', 'confetti', {
    elementCount: 42, spread: 62, startVelocity: 24, lifetime: 130,
    colors: ['#0B6B5E', '#7FB8AC', '#D99A16', '#F3EDE0'],
  })
  const fired = useRef(false)
  useEffect(() => {
    if (!fired.current) { fired.current = true; const t = setTimeout(reward, 260); return () => clearTimeout(t) }
  }, [reward])
  return <span id="ps-auto-reward" className="reward-anchor" aria-hidden="true" />
}
