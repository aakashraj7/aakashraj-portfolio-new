import { useEffect, useRef } from 'react'
import icon from '../assets/fav-icon.png'

const GRID = 240 // how finely the icon is read
const COUNT = 10000// particles that build it

// The site icon built from tiny particles inside the phone menu. They fly into
// place each time the menu opens and hold still; now and then one wave crosses
// from the top left to the bottom right. Like the dots elsewhere, they move away from a finger and a tap sends out a ring.
export default function MenuMark({ open }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const image = new Image()
    image.src = icon
    let raf = 0
    let cancelled = false

    // where the finger or mouse is, in the canvas's own pixels
    const finger = { x: 0, y: 0, near: false, force: 0 }
    let tap = null
    const move = (e) => {
      const box = canvas.getBoundingClientRect()
      finger.x = e.clientX - box.left
      finger.y = e.clientY - box.top
      finger.near = true
    }
    const down = (e) => {
      move(e)
      tap = { x: finger.x, y: finger.y, at: performance.now() }
    }
    const leave = () => (finger.near = false)
    const lift = (e) => e.pointerType !== 'mouse' && leave()
    const events = { pointerdown: down, pointermove: move, pointerup: lift, pointercancel: leave, pointerleave: leave }
    for (const [name, handler] of Object.entries(events)) canvas.addEventListener(name, handler)

    image.decode().then(() => {
      if (cancelled) return
      const small = document.createElement('canvas')
      small.width = small.height = GRID
      const s = small.getContext('2d', { willReadFrequently: true })
      // trim the thin white margin around the tile
      const edge = image.naturalWidth * 0.025
      const size = image.naturalWidth - edge * 2
      s.drawImage(image, edge, edge, size, size, 0, 0, GRID, GRID)
      const data = s.getImageData(0, 0, GRID, GRID).data

      const spots = []
      const corner = 0.22
      for (let y = 0; y < GRID; y++)
        for (let x = 0; x < GRID; x++) {
          const u = (x + 0.5) / GRID
          const v = (y + 0.5) / GRID
          // round the corners of the tile
          const dx = Math.max(corner - u, u - (1 - corner), 0)
          const dy = Math.max(corner - v, v - (1 - corner), 0)
          if (Math.hypot(dx, dy) <= corner && data[(y * GRID + x) * 4] > 128) spots.push([u, v])
        }
      const particles = Array.from({ length: COUNT }, () => {
        const [u, v] = spots[(Math.random() * spots.length) | 0]
        return {
          u: u + (Math.random() - 0.5) / GRID,
          v: v + (Math.random() - 0.5) / GRID,
          fromU: Math.random() * 2 - 0.5,
          fromV: Math.random() * 2 - 0.5,
          delay: Math.random() * 0.4,
          phase: Math.random() * 6.28,
        }
      })

      const start = performance.now()
      const draw = (now) => {
        const time = (now - start) / 1000
        const dpr = Math.min(window.devicePixelRatio, 2)
        const { clientWidth: w, clientHeight: h } = canvas
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr)
          canvas.height = Math.round(h * dpr)
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.clearRect(0, 0, w, h)
        const side = Math.min(w, h - 16, 220)
        g.fillStyle = '#fff'
        const dot = Math.max(1, side / 170)
        // still, except for one wave: first after a pause, then every few seconds.
        // "front" is where it is along the top-left to bottom-right diagonal (0 to 2)
        const since = time - 2.5
        const front = since < 0 ? -1 : ((since % 4.5) / 1.6) * 2.8 - 0.4
        finger.force += ((finger.near ? 1 : 0) - finger.force) * 0.15
        const age = tap ? (now - tap.at) / 900 : 1
        for (const p of particles) {
          const t = reduced ? 1 : Math.min(1, Math.max(0, (time - p.delay) / 0.9))
          const ease = 1 - (1 - t) ** 3
          let u = p.fromU + (p.u - p.fromU) * ease
          let v = p.fromV + (p.v - p.fromV) * ease
          // never quite at rest: each particle drifts in its own tiny slow circle
          if (!reduced) {
            u += Math.sin(time * 2.2 + p.phase) * 0.006 * ease
            v += Math.cos(time * 1.7 + p.phase * 3) * 0.006 * ease
          }
          const off = Math.abs(p.u + p.v - front)
          if (off < 0.4 && !reduced) {
            // the particles swell up and out as the wave passes, then settle
            const swell = Math.cos((off / 0.4) * (Math.PI / 2)) ** 2
            u += (p.u - 0.5) * 0.08 * swell - 0.035 * swell
            v += (p.v - 0.5) * 0.08 * swell - 0.035 * swell
          }
          let x = (w - side) / 2 + u * side
          let y = (h - side) / 2 + v * side
          // push away from the finger
          if (finger.force > 0.01) {
            const dx = x - finger.x
            const dy = y - finger.y
            const far = Math.hypot(dx, dy) || 1
            const push = Math.max(0, 1 - far / (side * 0.28)) * side * 0.14 * finger.force
            x += (dx / far) * push
            y += (dy / far) * push
          }
          // a tap sends a ring outwards
          if (age < 1) {
            const dx = x - tap.x
            const dy = y - tap.y
            const far = Math.hypot(dx, dy) || 1
            const push = Math.max(0, 1 - Math.abs(far - age * side * 1.3) / (side * 0.14)) * (1 - age) * side * 0.12
            x += (dx / far) * push
            y += (dy / far) * push
          }
          g.globalAlpha = ease
          g.fillRect(x, y, dot, dot)
        }
        if (!reduced) raf = requestAnimationFrame(draw)
      }
      raf = requestAnimationFrame(draw)
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      for (const [name, handler] of Object.entries(events)) canvas.removeEventListener(name, handler)
    }
  }, [open])

  return <canvas ref={ref} className="menu-mark" aria-hidden="true" />
}
