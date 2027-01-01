import { useEffect, useRef, useState } from 'react'

// how many tiny dots make up one day, and how bright they are, by level
const DOTS = [6, 10, 14, 19, 26]
const LIGHT = [0.2, 0.55, 0.72, 0.88, 1]
const BAND = 1.6 // room for the month names above each row, in day-widths
const TALL = 7 + BAND
const phone = window.matchMedia('(max-width: 700px)')
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const GATHER = 1600 // ms for one dot to arrive
const touch = window.matchMedia('(hover: none)').matches

const dayOf = (date) => new Date(`${date}T00:00`)
const nice = (date) => dayOf(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const count = (n) => `${n} contribution${n === 1 ? '' : 's'}`

// Weeks run left to right with Sunday at the top, as on GitHub. Phones have no room
// for a year in one line, so there it continues in rows underneath. Every day is a small
// disc of dots: they fly out from one point, settle into the calendar and shimmer.
export default function Heatmap({ days, label, seen }) {
  const [picked, setPicked] = useState(null)
  const [narrow, setNarrow] = useState(phone.matches)
  useEffect(() => {
    const update = () => setNarrow(phone.matches)
    phone.addEventListener('change', update)
    return () => phone.removeEventListener('change', update)
  }, [])
  const scroller = useRef(null)
  const canvas = useRef(null)
  const over = useRef(null)
  const started = useRef(null)

  const blanks = days.length ? dayOf(days[0].date).getDay() : 0
  // a short year keeps the same dot size as a full one
  const columns = Math.max(53, Math.ceil((days.length + blanks) / 7))
  const perRow = narrow ? Math.ceil(columns / 3) : columns
  const rows = Math.ceil(columns / perRow)
  const months = []
  days.forEach((d, i) => {
    const week = Math.floor((i + blanks) / 7)
    const row = Math.floor(week / perRow)
    const column = week % perRow
    const rowStart = column === 0 && (i + blanks) % 7 === 0
    if (i && !rowStart && !d.date.endsWith('-01')) return
    // a label needs a few weeks of room after the one before it
    const last = months.at(-1)
    if (last && last.row === row && column - last.column < 3) months.pop()
    if (column < perRow - 1) months.push({ row, column, name: dayOf(d.date).toLocaleDateString('en-GB', { month: 'short' }) })
  })

  // if it still has to scroll, start at the newest weeks
  useEffect(() => {
    scroller.current.scrollLeft = scroller.current.scrollWidth
    started.current = null // a new period, or a new visit, gathers again
  }, [label, seen])

  useEffect(() => {
    const el = canvas.current
    const g = el.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let cell = 0
    let dots = []
    let discs = []
    let frame = 0
    let built = 0

    function build() {
      const width = (built = el.clientWidth)
      const dpr = Math.min(window.devicePixelRatio, 2)
      cell = width / perRow
      const height = cell * TALL * rows
      el.width = Math.round(width * dpr)
      el.height = Math.round(height * dpr)
      el.style.height = `${height}px`
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const ox = scroller.current.scrollLeft + Math.min(width, scroller.current.clientWidth) / 2
      const oy = height / 2
      dots = []
      discs = []
      days.forEach((d, i) => {
        const column = Math.floor((i + blanks) / 7)
        const cx = ((column % perRow) + 0.5) * cell
        const cy = (Math.floor(column / perRow) * TALL + BAND + ((i + blanks) % 7) + 0.5) * cell
        const n = DOTS[d.level]
        discs.push({ i, cx, cy, light: LIGHT[d.level], wait: (column / columns) * 700 + 450 })
        for (let k = 0; k < n; k++) {
          // sunflower spacing fills a circle evenly
          const r = Math.sqrt((k + 0.5) / n) * cell * 0.38
          const a = k * GOLDEN + i
          const burst = Math.random() * Math.PI * 2
          dots.push({
            i,
            x: cx + Math.cos(a) * r,
            y: cy + Math.sin(a) * r,
            cx,
            cy,
            fromX: ox + Math.cos(burst) * cell * 0.4,
            fromY: oy + Math.sin(burst) * cell * 0.4,
            light: LIGHT[d.level],
            wait: (column / columns) * 700 + Math.random() * 450,
            phase: Math.random() * 6.28,
          })
        }
      })
    }

    function draw(now) {
      frame = 0
      g.clearRect(0, 0, el.width, el.height)
      if (seen) started.current ??= now
      const age = still ? 1e6 : started.current === null ? 0 : now - started.current
      const size = Math.max(1.3, cell * 0.14)
      const glint = (now / 9) % ((el.clientWidth + el.clientHeight) * 1.4)
      g.fillStyle = '#fff'
      // a soft disc fades in under each day as its dots arrive, to keep the calendar clear
      for (const d of discs) {
        const t = Math.min(1, Math.max(0, (age - d.wait) / GATHER))
        if (!t) continue
        g.globalAlpha = d.light * (over.current === d.i ? 0.6 : 0.38) * t * t
        g.beginPath()
        g.arc(d.cx, d.cy, cell * 0.4, 0, Math.PI * 2)
        g.fill()
      }
      for (const p of dots) {
        const t = Math.min(1, Math.max(0, (age - p.wait) / GATHER))
        if (!t) continue
        const e = 1 - (1 - t) ** 3
        const chosen = over.current === p.i
        const grow = chosen ? 1.35 : 1
        const drift = still ? 0 : 0.45
        const x = p.fromX + (p.cx + (p.x - p.cx) * grow - p.fromX) * e + Math.sin(now / 600 + p.phase) * drift
        const y = p.fromY + (p.cy + (p.y - p.cy) * grow - p.fromY) * e + Math.cos(now / 700 + p.phase) * drift
        const shine = still || t < 1 ? 0 : Math.max(0, 1 - Math.abs(p.x + p.y - glint) / (cell * 3))
        g.globalAlpha = Math.min(1, (chosen ? 1 : p.light + shine * 0.45) * Math.min(1, t * 3))
        g.fillRect(x - size / 2, y - size / 2, size, size)
      }
      if (seen && !still) frame = requestAnimationFrame(draw)
    }
    const redraw = () => (frame ||= requestAnimationFrame(draw))

    build()
    redraw()
    const observer = new ResizeObserver(() => {
      // rebuilding clears the canvas, so only do it when the width really changes
      if (Math.abs(el.clientWidth - built) < 2) return
      build()
      redraw()
    })
    observer.observe(el)
    el.addEventListener('redraw', redraw)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      el.removeEventListener('redraw', redraw)
    }
  }, [days, blanks, columns, perRow, rows, seen])

  function point(e) {
    const box = canvas.current.getBoundingClientRect()
    const size = box.width / perRow
    const column = Math.floor((e.clientX - box.left) / size)
    const y = (e.clientY - box.top) / size
    const row = Math.floor(y / TALL)
    const day = Math.floor(y - row * TALL - BAND)
    const i = (row * perRow + column) * 7 + day - blanks
    // the strip holding the month names is not a day
    const inside = day >= 0 && column >= 0 && column < perRow
    choose(inside && days[i] ? i : null)
  }
  function choose(i) {
    over.current = i
    setPicked(i === null ? null : days[i])
    canvas.current.dispatchEvent(new Event('redraw'))
  }

  return (
    <>
      <div className="heat-scroll" ref={scroller} tabIndex="0" role="img" aria-label={`Contribution heatmap, ${label}`}>
        <div className="heat">
          <canvas ref={canvas} onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => e.pointerType === 'mouse' && choose(null)} />
          <div className="months" aria-hidden="true">
            {months.map((m) => (
              <span key={`${m.row}-${m.column}`} style={{ left: `${(m.column / perRow) * 100}%`, top: `${(m.row / rows) * 100}%` }}>
                {m.name}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="heat-foot">
        <p aria-live="polite">{picked ? `${count(picked.count)} on ${nice(picked.date)}` : `${touch ? 'Tap' : 'Point at'} a day to see it.`}</p>
        <p className="legend" aria-hidden="true">
          Less {[0, 1, 2, 3, 4].map((l) => <i key={l} data-level={l} />)} More
        </p>
      </div>
    </>
  )
}
