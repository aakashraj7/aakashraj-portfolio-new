// Every shape is a list of N points (x, y, z). The engine slides dots between them.
const rand = (a = 1) => (Math.random() - 0.5) * 2 * a

// Draw something in white on a hidden canvas, then return the lit pixels.
function sample(draw, w = 600, h = 600) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  g.fillStyle = g.strokeStyle = '#fff'
  g.lineCap = g.lineJoin = 'round'
  draw(g, w, h)
  const data = g.getImageData(0, 0, w, h).data
  const pts = []
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2)
      if (data[(y * w + x) * 4 + 3] > 128) pts.push([x / w - 0.5, (0.5 - y / h) * (h / w)])
  return pts
}

function build(n, fn) {
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) out.set(fn(i), i * 3)
  return out
}

function flat(n, pts, width, depth = 0.25) {
  return build(n, () => {
    const p = pts[(Math.random() * pts.length) | 0]
    return [p[0] * width + rand(0.015), p[1] * width + rand(0.015), rand(depth)]
  })
}

export const sphere = (n, r) =>
  build(n, (i) => {
    const y = 1 - (2 * (i + 0.5)) / n
    const a = i * 2.39996
    const k = Math.sqrt(1 - y * y)
    const s = r * (Math.random() < 0.08 ? 1 + Math.random() * 0.25 : 1)
    return [Math.cos(a) * k * s, y * s, Math.sin(a) * k * s]
  })

// Anamorphic text: each dot is pushed a random distance along the line from the
// camera, so the word only lines up when seen straight on.
export function hiddenName(n, text, width, camZ) {
  const pts = sample(
    (g, w, h) => {
      g.font = '700 190px "Space Grotesk", sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(text, w / 2, h / 2, w * 0.96)
    },
    1200,
    300,
  )
  return build(n, () => {
    const p = pts[(Math.random() * pts.length) | 0]
    const s = 1 + rand(0.45)
    return [p[0] * width * s, p[1] * width * s, camZ * (1 - s)]
  })
}

export const field = (n, w, h) => build(n, () => [rand(w), rand(h), rand(5) - 3])

export const clusters = (n, centres, r) =>
  build(n, (i) => {
    const y = rand()
    const a = Math.random() * Math.PI * 2
    const k = Math.sqrt(1 - y * y)
    // one dot in five draws the thin outer globe, the rest form the skill clusters
    if (i % 5 === 0) return [Math.cos(a) * k * r, y * r, Math.sin(a) * k * r]
    const c = centres[i % centres.length]
    const s = r * 0.34 * Math.cbrt(Math.random())
    return [c[0] * r + Math.cos(a) * k * s, c[1] * r + y * s, c[2] * r + Math.sin(a) * k * s]
  })

const icons = {
  leaf(g) {
    g.beginPath()
    g.moveTo(130, 470)
    g.bezierCurveTo(60, 200, 280, 80, 500, 100)
    g.bezierCurveTo(520, 340, 380, 520, 130, 470)
    g.fill()
    g.globalCompositeOperation = 'destination-out'
    g.lineWidth = 16
    g.beginPath()
    g.moveTo(140, 460)
    g.quadraticCurveTo(300, 330, 440, 160)
    g.stroke()
    g.globalCompositeOperation = 'source-over'
    g.beginPath()
    g.moveTo(140, 465)
    g.lineTo(80, 530)
    g.stroke()
  },
  bolt(g) {
    g.beginPath()
    ;[[360, 40], [140, 340], [280, 340], [230, 560], [470, 240], [320, 240]].forEach((p, i) =>
      i ? g.lineTo(...p) : g.moveTo(...p),
    )
    g.fill()
  },
  wave(g) {
    g.lineWidth = 30
    ;[60, 150, 300, 200, 420, 240, 360, 130, 70].forEach((h, i) => {
      g.beginPath()
      g.moveTo(60 + i * 60, 300 - h / 2)
      g.lineTo(60 + i * 60, 300 + h / 2)
      g.stroke()
    })
  },
  question(g) {
    g.font = '700 560px "Space Grotesk", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('?', 300, 320)
  },
}

export const icon = (n, name, width) => flat(n, sample(icons[name]), width)

// Rings along the z axis; the shader moves them toward the viewer.
export const tunnel = (n) =>
  build(n, (i) => {
    const a = Math.random() * Math.PI * 2
    const ring = i % 26
    const r = 4.2 + rand(0.12)
    return [Math.cos(a) * r, Math.sin(a) * r, -24 + ring + rand(0.06)]
  })

export const oneDot = (n) =>
  build(n, (i) => {
    const y = rand()
    const a = Math.random() * Math.PI * 2
    const k = Math.sqrt(1 - y * y)
    const r = i % 6 === 0 ? 1.7 + rand(0.04) : 0.35 * Math.cbrt(Math.random())
    return [Math.cos(a) * k * r, y * r, Math.sin(a) * k * r]
  })
