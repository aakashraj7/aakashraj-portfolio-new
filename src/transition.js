// The screen between the portfolio and Memories. Dots gather into the name of the page
// you are going to, the browser loads it, and the same dots burst apart to show it.
// The two pages are separate loads, so each one draws its half.

const KEY = 'crossing'
const OUT = 850 // gathering
const HOLD = 150 // the word, once the new page is ready
const IN = 750 // bursting apart

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const isMemories = (path) => path.startsWith('/memories')
const clamp = (n) => Math.min(1, Math.max(0, n))

function screen(word) {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:100;touch-action:none'
  document.body.append(canvas)
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  const dpr = Math.min(window.devicePixelRatio, 2)
  canvas.width = w * dpr
  canvas.height = h * dpr
  const g = canvas.getContext('2d')
  g.scale(dpr, dpr)

  // where the dots land: the word, read off a hidden drawing of it on a grid
  const step = Math.max(4, Math.round(w / 220))
  const text = document.createElement('canvas')
  text.width = w
  text.height = h
  const t = text.getContext('2d', { willReadFrequently: true })
  const font = (size) => `700 ${size}px 'Space Grotesk', system-ui, sans-serif`
  t.font = font(100)
  t.font = font(Math.min(180, (w * 0.84 * 100) / t.measureText(word).width))
  t.textAlign = 'center'
  t.textBaseline = 'middle'
  t.fillStyle = '#fff'
  t.fillText(word, w / 2, h / 2)
  const data = t.getImageData(0, 0, w, h).data
  const dots = []
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step)
      if (data[(y * w + x) * 4 + 3] > 128) {
        const angle = Math.random() * Math.PI * 2
        const far = Math.max(w, h) * (0.35 + Math.random() * 0.5)
        dots.push({ x, y, dx: Math.cos(angle) * far, dy: Math.sin(angle) * far, delay: (x / w) * 0.3 })
      }

  // gathered: 0 to 1 on the way in. burst: 0 to 1 on the way out.
  const draw = (gathered, burst) => {
    g.clearRect(0, 0, w, h)
    g.globalAlpha = Math.min(clamp(gathered * 2.2), 1 - clamp((burst - 0.25) / 0.75))
    g.fillStyle = '#000'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fff'
    for (const d of dots) {
      const come = 1 - clamp((gathered - d.delay) / 0.7)
      const go = clamp((burst - d.delay * 0.5) / 0.75)
      const away = come ** 3 + go ** 2 // 0 means in place
      // a wave runs along the word while it holds
      const wave = Math.sin(performance.now() / 160 - d.x / 40) * 1.5 * (1 - clamp(away * 4))
      g.globalAlpha = (1 - come) * (1 - go)
      g.beginPath()
      g.arc(d.x + d.dx * away, d.y + d.dy * away + wave, step * 0.34, 0, 7)
      g.fill()
    }
  }

  // runs frame(0..1) over the given time. The timer finishes it in a tab that is not drawing.
  const run = (time, frame) =>
    new Promise((done) => {
      const start = performance.now()
      let raf = requestAnimationFrame(function tick(now) {
        const p = clamp((now - start) / time)
        frame(p)
        if (p < 1) raf = requestAnimationFrame(tick)
      })
      setTimeout(() => {
        cancelAnimationFrame(raf)
        frame(1)
        done()
      }, time)
    })

  return { canvas, draw, run }
}

const nameOf = (path) => (isMemories(path) ? 'MEMORIES' : 'PORTFOLIO')

// Call once as the page starts. The returned function lifts the screen when the page is drawn.
export function startTransitions() {
  let busy = false
  document.addEventListener(
    'click',
    (e) => {
      const link = e.target.closest('a[href]')
      if (!link || link.target || link.hasAttribute('download') || link.origin !== window.location.origin) return
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm()) return
      // only for crossing between the two pages, not for moving within one
      if (isMemories(link.pathname) === isMemories(window.location.pathname)) return
      e.preventDefault()
      if (busy) return
      busy = true
      const { draw, run } = screen(nameOf(link.pathname))
      run(OUT, (p) => draw(p, 0)).then(() => {
        sessionStorage.setItem(KEY, '1')
        window.location.assign(link.href)
      })
    },
    true,
  )

  // coming back with the Back button can restore a page with the screen still on it
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return
    busy = false
    sessionStorage.removeItem(KEY)
    document.querySelectorAll('body > canvas[aria-hidden]').forEach((c) => c.remove())
  })

  if (!sessionStorage.getItem(KEY)) return () => {}
  sessionStorage.removeItem(KEY)
  const { canvas, draw, run } = screen(nameOf(window.location.pathname))
  draw(1, 0)
  return () =>
    run(HOLD, () => draw(1, 0))
      .then(() => run(IN, (p) => draw(1, p)))
      .then(() => canvas.remove())
}
