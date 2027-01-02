import { useEffect, useRef, useState } from 'react'

const GRID = 90 // dots across
const src = '/media/me.webp'

// The photo arrives as the site's white dots, then sharpens into the real picture.
export default function Portrait({ alt }) {
  const ref = useRef(null)
  const [sharp, setSharp] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const image = new Image()
    image.src = src
    let raf = 0
    let cancelled = false

    image.decode().then(() => {
      if (cancelled) return
      const small = document.createElement('canvas')
      small.width = small.height = GRID
      const s = small.getContext('2d', { willReadFrequently: true })
      s.drawImage(image, 0, 0, GRID, GRID)
      const data = s.getImageData(0, 0, GRID, GRID).data
      const dots = Array.from({ length: GRID * GRID }, (_, i) => ({
        x: (i % GRID) + 0.5,
        y: Math.floor(i / GRID) + 0.5,
        fromX: Math.random() * GRID,
        fromY: Math.random() * GRID,
        delay: Math.random() * 0.5,
        light: (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.6 + data[i * 4 + 2] * 0.1) / 255,
      }))
      canvas.width = canvas.height = 900
      const cell = 900 / GRID
      const start = performance.now()
      const draw = (now) => {
        const time = (now - start) / 1000
        g.clearRect(0, 0, 900, 900)
        g.fillStyle = '#fff'
        for (const d of dots) {
          const t = Math.min(1, Math.max(0, (time - d.delay) / 1.1))
          const ease = 1 - (1 - t) ** 3
          g.globalAlpha = ease
          g.beginPath()
          g.arc((d.fromX + (d.x - d.fromX) * ease) * cell, (d.fromY + (d.y - d.fromY) * ease) * cell, d.light * cell * 0.55, 0, 7)
          g.fill()
        }
        if (time < 1.7) raf = requestAnimationFrame(draw)
        else setSharp(true)
      }
      raf = requestAnimationFrame(draw)
    }, () => setSharp(true))

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className={`portrait ${sharp ? 'sharp' : ''}`}>
      <canvas ref={ref} aria-hidden="true" />
      <img src={src} alt={alt} width="800" height="800" />
    </div>
  )
}
