import { useEffect, useRef } from 'react'
import { confetti, useReward } from 'react-rewards'

/* Confetti once when an automatic follow-up lands. Round 37: this module
   is lazy-loaded (React.lazy in App.jsx) so react-rewards stays out of
   the initial bundle; it only downloads after the first finished scan. */
export default function AutoReward() {
  const anchor = useRef(null)
  const { reward } = useReward(anchor, confetti, {
    elementCount: 42, spread: 62, startVelocity: 24, lifetime: 130,
    colors: ['#223154', '#8A94AD', '#D99A16', '#F3EDE0'],
  })
  const fired = useRef(false)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (document.querySelector('.app.reduce-motion')) return
    if (!fired.current) { fired.current = true; const t = setTimeout(reward, 260); return () => clearTimeout(t) }
  }, [reward])
  return <span ref={anchor} className="reward-anchor" aria-hidden="true" />
}
