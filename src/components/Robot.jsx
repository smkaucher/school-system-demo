import { useEffect, useRef, useState } from 'react'
import { drawRobot } from './robot3d.js'

/* চ্যাটের 3D পড়ুয়া রোবট। still দিলে স্থির (প্রতিটা উত্তরের পাশে)। */
export function Robot({ size = 40, thinking = false, still = false }) {
  const ref = useRef()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const frozen = still || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame, last = 0
    const loop = (now) => {
      frame = requestAnimationFrame(loop)
      if (now - last < 33) return
      last = now
      drawRobot(canvas, now / 1000, thinking)
    }
    if (!drawRobot(canvas, 0.2, thinking)) setFailed(true)
    else if (!frozen) frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [thinking, still, size])
  const px = Math.round(size * Math.min(window.devicePixelRatio || 1, 2))
  if (failed) return <span className="robot" style={{ fontSize: size * 0.7 }} aria-hidden="true">🤖</span>
  return <canvas ref={ref} className="robot" width={px} height={px} style={{ width: size, height: size }} aria-hidden="true" />
}
