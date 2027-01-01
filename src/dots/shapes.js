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

// A ball of radius r, plus two flat rings around it for the fire to orbit in.
export const sun = (n, r) =>
  build(n, (i) => {
    const a = Math.random() * Math.PI * 2
    if (i % 5 < 2) {
      const ring = r * (i % 5 ? 1.5 : 1.28) + rand(r * 0.035)
      return [Math.cos(a) * ring, rand(r * 0.025), Math.sin(a) * ring]
    }
    const y = rand()
    const k = Math.sqrt(1 - y * y) * r
    return [Math.cos(a) * k, y * r, Math.sin(a) * k]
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
    const s = 1 + rand(0.2)
    return [p[0] * width * s, p[1] * width * s, camZ * (1 - s)]
  })
}

export const field = (n, w, h) => build(n, () => [rand(w), rand(h), rand(5) - 3])

// A flat word facing the camera (used by the intro).
export function word(n, text, width) {
  const pts = sample(
    (g, w, h) => {
      g.font = '700 220px "Space Grotesk", sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(text, w / 2, h / 2, w * 0.96)
    },
    900,
    300,
  )
  return flat(n, pts, width, 0.15)
}

// Re-order a shape so that dot number i sits in roughly the same screen area in
// every shape. Dots then travel short, related paths instead of crossing at random.
const spread = (v) => {
  v = (v | (v << 8)) & 0x00ff00ff
  v = (v | (v << 4)) & 0x0f0f0f0f
  v = (v | (v << 2)) & 0x33333333
  return (v | (v << 1)) & 0x55555555
}

export function ordered(pos, camZ) {
  const n = pos.length / 3
  const xs = new Float32Array(n)
  const ys = new Float32Array(n)
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (let i = 0; i < n; i++) {
    const s = camZ / Math.max(2, camZ - pos[i * 3 + 2])
    const x = (xs[i] = pos[i * 3] * s)
    const y = (ys[i] = pos[i * 3 + 1] * s)
    x0 = Math.min(x0, x); x1 = Math.max(x1, x)
    y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  const keys = Array.from({ length: n }, (_, i) => {
    const u = (((xs[i] - x0) / (x1 - x0 || 1)) * 1023) | 0
    const v = (((ys[i] - y0) / (y1 - y0 || 1)) * 1023) | 0
    return spread(u) | (spread(v) << 1)
  })
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => keys[a] - keys[b])
  const out = new Float32Array(pos.length)
  order.forEach((from, to) => out.set(pos.subarray(from * 3, from * 3 + 3), to * 3))
  return out
}

// The club logo, sampled from its image: the light parts become dots and the dark
// lettering stays empty. The white circle is denser than the coloured pill.
export function logo(n, image, width) {
  const w = 720
  const h = Math.round((w * image.naturalHeight) / image.naturalWidth)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })
  g.drawImage(image, 0, 0, w, h)
  const data = g.getImageData(0, 0, w, h).data
  const pts = []
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4
      const [red, green, blue, alpha] = [data[i], data[i + 1], data[i + 2], data[i + 3]]
      // skip transparency, lettering and any plain white margin around the pill
      if (alpha < 128 || red < 150 || green < 110) continue
      const white = blue > 200
      const dx = x / w - 0.5
      const dy = (h / 2 - y) / w
      if (white && (x / w > 0.34 || Math.hypot((x - h / 2) / h, y / h - 0.5) > 0.5)) continue
      pts.push([dx, dy])
      if (white) pts.push([dx, dy])
    }
  return build(n, () => {
    const p = pts[(Math.random() * pts.length) | 0]
    return [p[0] * width + rand(0.008), p[1] * width + rand(0.008), rand(0.04)]
  })
}

// GitHub's mark (from their Octicons set): the disc becomes dots and the cat stays dark.
const MARK =
  'M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z'

export function githubMark(n, width) {
  const size = 320
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d', { willReadFrequently: true })
  g.scale(size / 16, size / 16)
  g.fill(new Path2D(MARK))
  const data = g.getImageData(0, 0, size, size).data
  const pts = []
  for (let y = 0; y < size; y += 2)
    for (let x = 0; x < size; x += 2)
      if (data[(y * size + x) * 4 + 3] > 128) pts.push([x / size - 0.5, 0.5 - y / size])
  return build(n, () => {
    const p = pts[(Math.random() * pts.length) | 0]
    return [p[0] * width + rand(0.008), p[1] * width + rand(0.008), rand(0.04)]
  })
}

const path = (g, points) => {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
}

// a large tick in a ring: the message has arrived
export const tick = (n, width) =>
  flat(
    n,
    sample((g) => {
      g.lineWidth = 34
      g.beginPath()
      g.arc(300, 300, 250, 0, Math.PI * 2)
      g.stroke()
      g.lineWidth = 58
      path(g, [[175, 310], [265, 400], [435, 210]])
    }),
    width,
    0.08,
  )

const icons = {
  // languages: </>
  code(g) {
    g.lineWidth = 42
    path(g, [[180, 170], [50, 300], [180, 430]])
    path(g, [[420, 170], [550, 300], [420, 430]])
    path(g, [[350, 130], [250, 470]])
  },
  // frameworks: stacked layers
  layers(g) {
    g.lineWidth = 30
    path(g, [[300, 70], [540, 190], [300, 310], [60, 190], [300, 70]])
    path(g, [[60, 300], [300, 420], [540, 300]])
    path(g, [[60, 410], [300, 530], [540, 410]])
  },
  // tools: a terminal window
  terminal(g) {
    g.lineWidth = 28
    g.strokeRect(50, 100, 500, 400)
    path(g, [[50, 185], [550, 185]])
    path(g, [[130, 260], [220, 335], [130, 410]])
    path(g, [[270, 420], [420, 420]])
  },
  // concepts: a binary tree
  tree(g) {
    g.lineWidth = 18
    const nodes = [[300, 90], [170, 280], [430, 280], [90, 490], [250, 490], [510, 490]]
    for (const [a, b] of [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]) path(g, [nodes[a], nodes[b]])
    for (const [x, y] of nodes) {
      g.beginPath()
      g.arc(x, y, 52, 0, Math.PI * 2)
      g.fill()
    }
  },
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

// A paper plane heading up and to the right, with a dotted trail behind it:
// a message on its way. Edges are dense so the folds read clearly.
export function paperPlane(n, size) {
  const nose = [1, 0.65, 0]
  const left = [-1, 0.22, -0.15]
  const fold = [-0.28, -0.08, 0.05]
  const keel = [-0.12, -0.68, -0.05]
  const right = [0.42, -0.62, 0.3]
  const inner = [0.08, -0.34, 0.05]
  const edges = [[nose, left], [left, fold], [fold, nose], [nose, right], [right, inner], [fold, keel], [keel, inner], [inner, nose]]
  // wings, with the share of dots each gets: the difference shows the fold
  const faces = [[nose, left, fold, 0.2], [nose, fold, right, 0.4], [fold, keel, inner, 0.03]]
  // the trail curves in from the lower left
  const trail = [[-1.5, -1.05], [-0.55, -1.15], [-0.75, -0.4], [-0.5, -0.22]]
  const bezier = (t, k) =>
    (1 - t) ** 3 * trail[0][k] + 3 * (1 - t) ** 2 * t * trail[1][k] + 3 * (1 - t) * t * t * trail[2][k] + t ** 3 * trail[3][k]

  return build(n, () => {
    let pick = Math.random()
    let p
    if (pick < 0.07) {
      const t = (Math.floor(Math.random() * 9) + Math.random() * 0.5) / 9
      p = [bezier(t, 0), bezier(t, 1), 0]
    } else if (pick < 0.44) {
      const [a, b] = edges[(Math.random() * edges.length) | 0]
      const t = Math.random()
      p = a.map((v, k) => v + (b[k] - v) * t)
    } else {
      pick = Math.random() * 0.63
      const [a, b, c] = faces.find((f) => (pick -= f[3]) <= 0) || faces[1]
      let u = Math.random()
      let v = Math.random()
      if (u + v > 1) [u, v] = [1 - u, 1 - v]
      p = a.map((q, k) => q + (b[k] - q) * u + (c[k] - q) * v)
    }
    return p.map((q) => q * size + rand(0.008))
  })
}
