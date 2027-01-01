import { useEffect, useRef } from 'react'

const COUNT = 2600

// [x, y, width, height] of each part of a little resume page, in a 100 x 130 box
const PARTS = [
  [14, 14, 44, 8], // name
  [14, 28, 72, 2.5],
  [14, 42, 30, 4], // heading
  [14, 52, 72, 2.5],
  [14, 60, 64, 2.5],
  [14, 68, 70, 2.5],
  [14, 82, 30, 4], // heading
  [14, 92, 72, 2.5],
  [14, 100, 56, 2.5],
  [14, 108, 68, 2.5],
  // the edges of the sheet
  [0, 0, 100, 1],
  [0, 129, 100, 1],
  [0, 0, 1, 130],
  [99, 0, 1, 130],
]

// Particles gather into a resume page while the real one is on its way,
// with a wave running from the top left to the bottom right.
export default function ResumeLoader() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const total = PARTS.reduce((sum, [, , w, h]) => sum + w * h, 0)

    // each part gets particles according to its size
    const particles = Array.from({ length: COUNT }, () => {
      let pick = Math.random() * total
      const [x, y, w, h] = PARTS.find(([, , w, h]) => (pick -= w * h) <= 0) || PARTS[0]
      return {
        x: x + Math.random() * w,
        y: y + Math.random() * h,
        fromX: Math.random() * 300 - 100,
        fromY: Math.random() * 300 - 85,
        delay: Math.random() * 0.4,
        phase: Math.random() * 6.28,
      }
    })

    const start = performance.now()
    let raf
    const draw = (now) => {
      const time = (now - start) / 1000
      const dpr = Math.min(window.devicePixelRatio, 2)
      const { clientWidth: w, clientHeight: h } = canvas
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      g.fillStyle = '#fff'
      const scale = Math.min(w / 140, h / 160)
      // where the wave is along the diagonal, 0 (top left) to 230 (bottom right)
      const front = (((time - 0.9) % 1.6) / 1.2) * 300 - 35

      for (const p of particles) {
        const t = reduced ? 1 : Math.min(1, Math.max(0, (time - p.delay) / 0.8))
        const ease = 1 - (1 - t) ** 3
        let x = p.fromX + (p.x - p.fromX) * ease
        let y = p.fromY + (p.y - p.fromY) * ease
        if (!reduced) {
          x += Math.sin(time * 2.2 + p.phase) * 0.5
          y += Math.cos(time * 1.7 + p.phase * 3) * 0.5
          const off = Math.abs(p.x + p.y - front)
          if (time > 0.9 && off < 35) {
            const swell = Math.cos((off / 35) * (Math.PI / 2)) ** 2
            x += (p.x - 50) * 0.08 * swell - 4 * swell
            y += (p.y - 65) * 0.08 * swell - 4 * swell
          }
        }
        g.globalAlpha = ease
        g.fillRect((w - 100 * scale) / 2 + x * scale, (h - 130 * scale) / 2 + y * scale, 1.6, 1.6)
      }
      if (!reduced) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="loader" role="status">
      <canvas ref={ref} aria-hidden="true" />
      <p>Fetching the latest resume…</p>
    </div>
  )
}
