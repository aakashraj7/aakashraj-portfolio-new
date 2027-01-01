import { useEffect, useRef } from 'react'

const HEIGHT = 48

// Scroll progress drawn as a small spirit: a bright head that leaves a wavy,
// misty trail of particles behind it.
export default function Mist() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // one soft glow, drawn many times at different sizes
    const puff = document.createElement('canvas')
    puff.width = puff.height = 64
    const p = puff.getContext('2d')
    const glow = p.createRadialGradient(32, 32, 0, 32, 32, 32)
    glow.addColorStop(0, '#fff')
    glow.addColorStop(0.3, '#fff6')
    glow.addColorStop(1, '#fff0')
    p.fillStyle = glow
    p.fillRect(0, 0, 64, 64)

    let width = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2)
      width = canvas.clientWidth
      canvas.width = width * dpr
      canvas.height = HEIGHT * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const dot = (x, y, size, alpha) => {
      g.globalAlpha = Math.max(0, Math.min(1, alpha))
      g.drawImage(puff, x - size / 2, y - size / 2, size, size)
    }

    const particles = []
    let head = 0
    let last = performance.now()
    let time = 0
    let due = 0
    let raf

    // height of the trail at x; it waves more the closer it is to the head
    const wave = (x) => {
      const calm = reduced ? 0 : Math.max(0.25, 1 - (head - x) / 420)
      return HEIGHT / 2 + (Math.sin(x * 0.035 - time * 4) * 7 + Math.sin(x * 0.083 + time * 2.3) * 3) * calm
    }

    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!reduced) time += dt

      const max = document.documentElement.scrollHeight - window.innerHeight
      const goal = max > 0 ? Math.min(1, window.scrollY / max) * width : 0
      const before = head
      head += (goal - head) * (reduced ? 1 : 1 - Math.exp(-dt * 7))

      g.clearRect(0, 0, width, HEIGHT)
      if (head < 1) {
        particles.length = 0
        return
      }
      g.globalCompositeOperation = 'lighter'

      // two thin ribbons
      for (const [shift, alpha, line] of [[0, 0.75, 1.2], [2.2, 0.3, 0.8]]) {
        const fade = g.createLinearGradient(0, 0, head, 0)
        fade.addColorStop(0, '#fff0')
        fade.addColorStop(1, '#fff')
        g.strokeStyle = fade
        g.globalAlpha = alpha
        g.lineWidth = line
        g.beginPath()
        for (let x = 0; x <= head; x += 4) {
          const y = wave(x + shift * 30) + (shift ? Math.sin(x * 0.02 + time) * 3 : 0)
          if (x) g.lineTo(x, y)
          else g.moveTo(x, y)
        }
        g.lineTo(head, wave(head))
        g.stroke()
      }

      // mist hanging around the trail
      for (let x = head; x > Math.max(0, head - 260); x -= 14) {
        const age = (head - x) / 260
        dot(x, wave(x) + Math.sin(x * 0.11 - time * 1.5) * 3, 28 + age * 18, 0.24 * (1 - age))
      }

      if (!reduced) {
        // more particles while moving fast
        due += dt * (45 + Math.min(220, Math.abs(head - before) * 14))
        while (due >= 1) {
          due -= 1
          const x = head - Math.random() ** 2 * Math.min(head, 220)
          particles.push({
            x,
            y: wave(x),
            vx: -8 - Math.random() * 30,
            vy: (Math.random() - 0.5) * 16,
            size: 3 + Math.random() * 6,
            life: 1,
            phase: Math.random() * 6.28,
          })
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const q = particles[i]
          q.life -= dt * 0.9
          if (q.life <= 0) {
            particles.splice(i, 1)
            continue
          }
          q.x += q.vx * dt
          q.y += (q.vy + Math.sin(time * 5 + q.phase) * 10) * dt
          dot(q.x, q.y, q.size, q.life)
        }
      }

      // the head of the spirit
      const pulse = reduced ? 1 : 1 + Math.sin(time * 5) * 0.12
      dot(head, wave(head), 40 * pulse, 0.65)
      dot(head, wave(head), 11, 1)
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
    }
    raf = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={ref} className="mist" aria-hidden="true" />
}
