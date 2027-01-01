// The first-visit sequence: square blocks appear, are cut and broken into dots,
// the freed dots try a few shapes, say hello, and make way for the page.
const rand = (a = 1) => (Math.random() - 0.5) * 2 * a

function build(n, fn) {
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) out.set(fn(i), i * 3)
  return out
}

// Six squares packed with dots in a grid. Dot number i keeps its block and its
// place inside it in all four states, so the pieces visibly come from the squares.
function blockStages(n, vw, vh) {
  const columns = vw > vh ? 3 : 2
  const rows = 6 / columns
  const side = vw > vh ? Math.min(vh * 0.2, vw * 0.17) : Math.min(vw * 0.26, vh * 0.12)
  const step = side * 1.3
  const across = Math.ceil(Math.sqrt(n / 6))
  // where a dot sits: its block's middle, and its spot from -0.5 to 0.5 inside it
  const spot = (i) => {
    const block = i % 6
    const k = Math.floor(i / 6)
    return {
      block,
      cx: ((block % columns) - (columns - 1) / 2) * step,
      cy: ((rows - 1) / 2 - Math.floor(block / columns)) * step,
      u: (k % across) / (across - 1) - 0.5,
      v: Math.floor(k / across) / (across - 1) - 0.5,
    }
  }
  const noise = (a, b) => {
    const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return x - Math.floor(x) - 0.5
  }

  return {
    seed: build(n, (i) => {
      const s = spot(i)
      return [s.cx + s.u * side * 0.03, s.cy + s.v * side * 0.03, 0]
    }),
    blocks: build(n, (i) => {
      const s = spot(i)
      return [s.cx + s.u * side, s.cy + s.v * side, 0]
    }),
    // one slanted cut each way, and the four pieces slide apart
    cut: build(n, (i) => {
      const s = spot(i)
      const right = s.u > s.v * 0.35 ? 1 : -1
      const top = s.v > -s.u * 0.35 ? 1 : -1
      const gap = side * 0.11
      return [s.cx * 1.08 + s.u * side + right * gap, s.cy * 1.08 + s.v * side + top * gap, 0]
    }),
    // sixteen shards per block, each thrown its own way
    shards: build(n, (i) => {
      const s = spot(i)
      const a = Math.min(3, Math.floor((s.u + 0.5) * 4))
      const b = Math.min(3, Math.floor((s.v + 0.5) * 4))
      const id = s.block * 16 + a * 4 + b
      const mx = (a + 0.5) / 4 - 0.5
      const my = (b + 0.5) / 4 - 0.5
      const turn = noise(id, 3) * 2.4
      const x = (s.u - mx) * side * 0.8
      const y = (s.v - my) * side * 0.8
      return [
        s.cx * 1.2 + mx * side * 2 + noise(id, 1) * side * 0.5 + x * Math.cos(turn) - y * Math.sin(turn),
        s.cy * 1.2 + my * side * 2 + noise(id, 2) * side * 0.5 + x * Math.sin(turn) + y * Math.cos(turn),
        noise(id, 4) * 2,
      ]
    }),
  }
}

// leans a shape towards the viewer, so that turning it shows its depth
const tilt = ([x, y, z], a = 0.5) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]

function freeShapes(n, r) {
  return {
    cube: build(n, (i) => {
      const half = r * 0.72
      const t = rand()
      const end = () => (Math.random() < 0.5 ? -half : half)
      // mostly edges, with a light dusting on the faces
      const p = i % 5 ? [t * half, end(), end()] : [rand(half), rand(half), end()]
      const turn = i % 3
      return tilt([p[turn], p[(turn + 1) % 3], p[(turn + 2) % 3]])
    }),
    ring: build(n, () => {
      const a = Math.random() * Math.PI * 2
      const b = Math.random() * Math.PI * 2
      const k = r + Math.cos(b) * r * 0.28
      return tilt([Math.cos(a) * k, Math.sin(b) * r * 0.28, Math.sin(a) * k], 0.75)
    }),
    helix: build(n, (i) => {
      const t = rand()
      const a = t * Math.PI * 2.6 + (i % 2) * Math.PI
      // every eighth dot bridges the two strands
      const k = i % 8 ? r * 0.55 : rand(r * 0.55)
      const y = i % 8 ? t : Math.round(t * 9) / 9
      const angle = i % 8 ? a : y * Math.PI * 2.6
      return [Math.cos(angle) * k + rand(0.03), y * r * 1.25 + rand(0.03), Math.sin(angle) * k + rand(0.03)]
    }),
  }
}

export function introStages(n, vw, vh) {
  const stages = {}
  // upright screens: everything sits a little high, clear of the loading text
  const lift = vw > vh ? 0 : vh * 0.08
  for (const [name, pos] of Object.entries(blockStages(n, vw, vh))) {
    const dot = { seed: 1, blocks: 2.4, cut: 2.4, shards: 1.6 }[name]
    stages[name] = { pos, off: [0, lift, 0], alpha: 1, exact: true, dot }
  }
  for (const [name, pos] of Object.entries(freeShapes(n, Math.min(vh * 0.3, vw * 0.32)))) {
    stages[name] = { pos, off: [0, lift, 0], alpha: 0.9, spin: 0.9 }
  }
  return stages
}

// [seconds, shape, seconds to get there, how dots set off, how much they swirl, caption]
export const script = [
  [0, 'seed', 0.001, 'down', 0],
  [0.15, 'blocks', 1, 'down', 0, 'Loading blocks'],
  [1.7, 'cut', 0.45, 'down', 0, 'Cutting the blocks'],
  [2.5, 'shards', 0.6, 'out', 0, 'Breaking them into dots'],
  [3.4, 'cube', 1, 'down', 0.55, 'Dots set free: a cube'],
  [4.7, 'ring', 1, 'up', 0.55, 'Now a ring'],
  [6, 'helix', 1, 'down', 0.55, 'Now a spiral'],
  [7.3, 'hello', 1.3, 'down', 0.55, 'Saying hello'],
]
export const LENGTH = 9.2
