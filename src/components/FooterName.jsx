import { useEffect, useRef } from 'react'

// The name in particles: they drift a little, move out of the way of a pointer
// or finger, then settle back.
export default function FooterName({ text }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -999, y: -999 }
    let dots = []
    let width = 0
    let height = 0
    let raf = 0

    const build = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return
      const dpr = Math.min(window.devicePixelRatio, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr

      // write the word once off screen, then keep a dot wherever there is ink
      const c = document.createElement('canvas')
      c.width = width
      c.height = height
      const t = c.getContext('2d', { willReadFrequently: true })
      t.font = `900 100px "Space Grotesk", sans-serif`
      t.font = `900 ${Math.min(height, (100 * width * 0.98) / t.measureText(text).width)}px "Space Grotesk", sans-serif`
      t.textAlign = 'center'
      t.textBaseline = 'middle'
      t.fillText(text, width / 2, height / 2)
      const data = t.getImageData(0, 0, width, height).data
      const gap = width < 600 ? 3 : 5
      dots = []
      for (let y = 0; y < height; y += gap)
        for (let x = 0; x < width; x += gap)
          if (data[(y * width + x) * 4 + 3] > 128) dots.push({ hx: x, hy: y, x, y, phase: Math.random() * 6.28 })
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      paint(0)
    }

    const paint = (time) => {
      g.clearRect(0, 0, width, height)
      g.fillStyle = '#fff'
      const size = width < 600 ? 1.6 : 2.4
      for (const d of dots) {
        let tx = d.hx
        let ty = d.hy
        if (!reduced) {
          tx += Math.sin(time * 1.4 + d.phase) * 0.7
          ty += Math.cos(time * 1.2 + d.phase) * 0.7
          const dx = d.hx - pointer.x
          const dy = d.hy - pointer.y
          const dist = Math.hypot(dx, dy) || 1
          if (dist < 80) {
            tx += (dx / dist) * (80 - dist) * 0.8
            ty += (dy / dist) * (80 - dist) * 0.8
          }
        }
        d.x += (tx - d.x) * 0.12
        d.y += (ty - d.y) * 0.12
        // a band of light that crosses the word again and again
        const light = reduced ? 0 : Math.max(0, 1 - Math.abs(d.hx - (((time * 0.25) % 1.6) - 0.3) * width) / (width * 0.12))
        g.globalAlpha = 0.45 + 0.55 * light
        g.fillRect(d.x, d.y, size, size)
      }
    }

    const tick = (now) => {
      paint(now / 1000)
      raf = requestAnimationFrame(tick)
    }
    // only animate while it is on screen
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      if (entry.isIntersecting && !reduced) raf = requestAnimationFrame(tick)
    })
    const sized = new ResizeObserver(build)
    const move = (e) => {
      const box = canvas.getBoundingClientRect()
      pointer.x = e.clientX - box.left
      pointer.y = e.clientY - box.top
    }
    const leave = () => {
      pointer.x = pointer.y = -999
    }
    seen.observe(canvas)
    sized.observe(canvas)
    document.fonts.ready.then(build)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerdown', move)
    canvas.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      seen.disconnect()
      sized.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerdown', move)
      canvas.removeEventListener('pointerleave', leave)
    }
  }, [text])

  return <canvas ref={ref} className="foot-big" aria-hidden="true" />
}
