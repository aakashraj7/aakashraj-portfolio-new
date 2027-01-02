import { useEffect, useRef } from 'react'

const SYMBOL = 1600 // particles in the symbol
const RING = 700 // particles in the loading ring
const EACH = 0.75 // seconds per symbol

// points inside a symbol, from -1 to 1
function sample(draw) {
  const c = document.createElement('canvas')
  c.width = c.height = 200
  const g = c.getContext('2d', { willReadFrequently: true })
  g.strokeStyle = '#fff'
  g.lineWidth = 15
  g.lineCap = g.lineJoin = 'round'
  draw(g)
  const data = g.getImageData(0, 0, 200, 200).data
  const points = []
  for (let y = 0; y < 200; y += 2)
    for (let x = 0; x < 200; x += 2) if (data[(y * 200 + x) * 4 + 3] > 128) points.push([x / 100 - 1, y / 100 - 1])
  return points
}

const lines = (g, ...paths) => {
  for (const path of paths) {
    g.beginPath()
    path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.stroke()
  }
}

const symbols = [
  // </>
  (g) => lines(g, [[60, 55], [18, 100], [60, 145]], [[118, 45], [82, 155]], [[140, 55], [182, 100], [140, 145]]),
  // { }
  (g) =>
    lines(
      g,
      [[82, 40], [62, 52], [62, 88], [40, 100], [62, 112], [62, 148], [82, 160]],
      [[118, 40], [138, 52], [138, 88], [160, 100], [138, 112], [138, 148], [118, 160]],
    ),
  // a database
  (g) => {
    for (const y of [52, 88, 124]) {
      g.beginPath()
      g.ellipse(100, y, 55, 18, 0, 0, Math.PI * 2)
      g.stroke()
    }
    lines(g, [[45, 52], [45, 150]], [[155, 52], [155, 150]])
    g.beginPath()
    g.ellipse(100, 150, 55, 18, 0, 0, Math.PI)
    g.stroke()
  },
]

// Code symbols that turn into one another inside a spinning ring: it never
// stops moving, so it is clear the page is still loading.
export default function ResumingDots() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const shapes = symbols.map((draw) => {
      const points = sample(draw)
      return Array.from({ length: SYMBOL }, () => points[(Math.random() * points.length) | 0])
        // sorted left to right, so particles travel short ways between symbols
        .sort((a, b) => a[0] - b[0])
    })
    const phases = Array.from({ length: SYMBOL }, () => Math.random() * 6.28)
    const ring = Array.from({ length: RING }, (_, i) => ({ at: i / RING, off: Math.random() - 0.5 }))

    const start = performance.now()
    let raf
    const draw = (now) => {
      const time = reduced ? 0 : Math.max(0, now - start) / 1000 // the first frame can be dated before start
      const dpr = Math.min(window.devicePixelRatio, 2)
      const size = canvas.clientWidth
      if (canvas.width !== Math.round(size * dpr)) canvas.width = canvas.height = Math.round(size * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, size, size)
      g.fillStyle = '#fff'
      const half = size / 2

      const step = Math.floor(time / EACH)
      const from = shapes[step % shapes.length]
      const to = shapes[(step + 1) % shapes.length]
      // hold the symbol, then morph into the next
      const t = Math.max(0, (time / EACH - step - 0.45) / 0.55)
      const ease = t * t * (3 - 2 * t)
      const scatter = Math.sin(t * Math.PI) * 0.12

      g.globalAlpha = 1
      for (let i = 0; i < SYMBOL; i++) {
        const x = from[i][0] + (to[i][0] - from[i][0]) * ease + Math.sin(time * 5 + phases[i]) * (0.008 + scatter)
        const y = from[i][1] + (to[i][1] - from[i][1]) * ease + Math.cos(time * 4 + phases[i]) * (0.008 + scatter)
        g.fillRect(half + x * half * 0.62, half + y * half * 0.62, 1.6, 1.6)
      }

      // the ring: a bright head with a fading tail, going round
      for (const p of ring) {
        const angle = p.at * Math.PI * 2
        const behind = (((time * 0.8 - p.at) % 1) + 1) % 1
        const r = half * (0.9 + p.off * 0.07)
        g.globalAlpha = 0.12 + 0.88 * (1 - behind) ** 3
        g.fillRect(half + Math.cos(angle) * r, half + Math.sin(angle) * r, 1.6, 1.6)
      }
      if (!reduced) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="resuming-globe" aria-hidden="true" />
}
