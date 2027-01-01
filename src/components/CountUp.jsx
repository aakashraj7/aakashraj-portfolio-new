import { useEffect, useState } from 'react'

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Counts from zero to the value each time `run` turns on.
export default function CountUp({ value, run, delay = 0 }) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    let frame = 0
    const start = performance.now() + delay
    const step = (now) => {
      const t = !run ? 0 : still ? 1 : Math.min(1, Math.max(0, (now - start) / 1400))
      setShown(Math.round(value * (1 - (1 - t) ** 3)))
      if (run && t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, run, delay])

  return shown
}
