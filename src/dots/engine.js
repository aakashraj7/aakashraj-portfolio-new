import * as THREE from 'three'
import * as shapes from './shapes'

const CAM_Z = 10
// Where the pointer must be (-1..1) for the hidden name to line up.
const SWEET = { x: 0.45, y: -0.25 }

export const CLUSTER_CENTRES = [
  [-0.75, 0.5, 0.45],
  [0.75, 0.45, -0.5],
  [0.5, -0.6, 0.65],
  [-0.55, -0.55, -0.6],
]

// A dot waits for its delay, then travels for this share of the whole move.
const TRAVEL = 0.6
const TWIST = 0.55
const LIFT = 1.1

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aSeed;
  attribute float aDelay;
  uniform float uMix, uTime, uScale, uSize, uFlow, uAspect, uRipple;
  uniform mat3 uRot;
  uniform vec3 uOff;
  uniform vec2 uPointer, uClick;
  varying float vAlpha;

  void main() {
    float t = clamp((uMix - aDelay) / ${TRAVEL.toFixed(2)}, 0.0, 1.0);
    t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;

    vec3 target = aTo;
    if (uFlow > 0.5) target.z = mod(target.z + 24.0 + uTime * 3.0, 26.0) - 18.0;
    target = uRot * target + uOff;

    // all dots curve the same way, so a change reads as one flowing movement
    vec3 p = mix(aFrom, target, t);
    float s = sin(t * 3.14159265);
    float a = s * ${TWIST.toFixed(2)};
    p.xy = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a));
    p.z += s * ${LIFT.toFixed(2)} * aSeed;
    p *= uScale;

    vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    // push dots away from the pointer, and let clicks send a ring outwards
    vec2 ndc = clip.xy / clip.w;
    vec2 d = (ndc - uPointer) * vec2(uAspect, 1.0);
    float len = length(d);
    vec2 push = (d / max(len, 0.001)) * smoothstep(0.22, 0.0, len) * 0.07;
    vec2 c = (ndc - uClick) * vec2(uAspect, 1.0);
    float cl = length(c);
    float ring = smoothstep(0.12, 0.0, abs(cl - uRipple * 1.6)) * max(0.0, 1.0 - uRipple);
    push += (c / max(cl, 0.001)) * ring * 0.09;
    clip.xy += push / vec2(uAspect, 1.0) * clip.w;

    gl_Position = clip;
    gl_PointSize = uSize * (0.6 + aSeed) * clamp(10.0 / clip.w, 0.5, 2.5);
    vAlpha = (0.45 + 0.55 * fract(aSeed * 7.0)) * smoothstep(0.3, 2.5, clip.w);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uAlpha;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha * uAlpha * smoothstep(0.5, 0.15, d));
  }
`

export function createDots(host, { onFrame, intro, onIntroEnd }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  const dpr = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  host.appendChild(renderer.domElement)

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // fewer dots on phones, whichever way they are held
  const N = Math.min(window.innerWidth, window.innerHeight) < 600 ? 7000 : 18000
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.z = CAM_Z

  const geo = new THREE.BufferGeometry()
  const attr = () => new THREE.BufferAttribute(new Float32Array(N * 3), 3)
  geo.setAttribute('position', attr())
  geo.setAttribute('aFrom', attr())
  geo.setAttribute('aTo', attr())
  const seeds = Float32Array.from({ length: N }, Math.random)
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
  geo.setAttribute('aDelay', new THREE.BufferAttribute(new Float32Array(N), 1))

  const u = {
    uMix: { value: 1 },
    uTime: { value: 0 },
    uScale: { value: 1 },
    uSize: { value: 2 * dpr },
    uAlpha: { value: 1 },
    uFlow: { value: 0 },
    uAspect: { value: 1 },
    uRipple: { value: 1 },
    uRot: { value: new THREE.Matrix3() },
    uOff: { value: new THREE.Vector3() },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uClick: { value: new THREE.Vector2(9, 9) },
  }
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  })
  const points = new THREE.Points(geo, material)
  points.frustumCulled = false
  scene.add(points)

  let stages = {}
  let anchors = []
  let active = null // name of the shape the dots are heading to
  let duration = 1.5
  let alphaFrom = 0.9
  let alphaTo = 0.9
  let candidate = null
  let candidateFor = 0
  let introTime = intro && !reduced ? 0 : -1
  const pointer = { x: 0, y: 0 }
  const drag = { x: 0, y: 0, down: false, lastX: 0, lastY: 0 }
  let revealed = false

  function layout() {
    // the host is as tall as the screen with the phone's toolbar hidden
    const w = host.clientWidth
    const h = host.clientHeight
    renderer.setSize(w, h, false)
    // dots grow together with the text on large screens
    const textScale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 17
    u.uSize.value = 2 * dpr * Math.max(1, textScale)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    u.uAspect.value = w / h
    const vh = 2 * CAM_Z * Math.tan((25 * Math.PI) / 180)
    const vw = vh * camera.aspect
    const wide = camera.aspect > 1
    const side = wide ? [vw * 0.23, 0, 0] : [0, vh * 0.24, 0]
    const left = [-side[0], side[1], 0]
    const size = wide ? Math.min(vh * 0.62, vw * 0.4) : Math.min(vw * 0.72, vh * 0.3)
    const r = size * 0.55
    const names = ['leaf', 'bolt', 'wave', 'question']
    stages = {
      hero: { pos: shapes.sphere(N, r * 1.15), off: wide ? side : [0, vh * 0.14, 0], spin: 0.12, alpha: 0.85 },
      name: { pos: shapes.hiddenName(N, 'AAKASHRAJ', vw * 0.86, CAM_Z), off: [0, 0, 0], illusion: true, alpha: 0.9 },
      about: { pos: shapes.field(N, vw * 0.8, vh * 0.8), off: [0, 0, 0], alpha: 0.18 },
      skills: { pos: shapes.clusters(N, CLUSTER_CENTRES, r * 0.82), off: side, drag: true, alpha: 0.75 },
      journey: { pos: shapes.tunnel(N), off: [0, 0, 0], flow: reduced ? 0 : 1, alpha: 0.5 },
      contact: { pos: shapes.oneDot(N), off: wide ? [0, 1.6, 0] : [0, 2, 0], spin: 0.3, alpha: 0.9 },
    }
    names.forEach((name, i) => {
      stages[name] = { pos: shapes.icon(N, name, size), off: i % 2 && wide ? left : side, sway: true, alpha: 0.85 }
    })
    const wordWidth = Math.min(vw * 0.8, vh * 1.5)
    stages.spark = { pos: shapes.sphere(N, 0.07), off: [0, 0, 0], alpha: 1 }
    stages.burst = { pos: shapes.field(N, vw * 0.75, vh * 0.7), off: [0, 0, 0], alpha: 0.9 }
    stages.hello = { pos: shapes.word(N, 'HELLO.', wordWidth), off: [0, 0, 0], alpha: 1 }
    for (const stage of Object.values(stages)) stage.pos = shapes.ordered(stage.pos, CAM_Z)
    stages.skills.radius = r * 0.82

    measure()
    // after a resize, show the new shape straight away
    if (active) {
      geo.attributes.aTo.array.set(stages[active].pos)
      geo.attributes.aTo.needsUpdate = true
      u.uMix.value = 1
    }
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
  const v = new THREE.Vector3()

  // Start moving to another shape from wherever the dots are right now, so that a
  // change can be interrupted at any moment without a jump.
  function morph(name, seconds, sweep = 'down') {
    const from = geo.attributes.aFrom.array
    const to = geo.attributes.aTo.array
    const delay = geo.attributes.aDelay.array
    if (active) {
      const flowing = u.uFlow.value > 0.5
      for (let i = 0; i < N; i++) {
        const j = i * 3
        const t = ease(Math.min(1, Math.max(0, (u.uMix.value - delay[i]) / TRAVEL)))
        v.set(to[j], to[j + 1], to[j + 2])
        if (flowing) v.z = ((((v.z + 24 + u.uTime.value * 3) % 26) + 26) % 26) - 18
        v.applyMatrix3(u.uRot.value).add(u.uOff.value)
        const x = from[j] + (v.x - from[j]) * t
        const y = from[j + 1] + (v.y - from[j + 1]) * t
        const s = Math.sin(t * Math.PI)
        const a = s * TWIST
        from[j] = x * Math.cos(a) - y * Math.sin(a)
        from[j + 1] = x * Math.sin(a) + y * Math.cos(a)
        from[j + 2] += (v.z - from[j + 2]) * t + s * LIFT * seeds[i]
      }
    } else {
      from.set(stages[name].pos)
    }
    to.set(stages[name].pos)
    // the order in which dots set off: a wave across the screen, or outwards
    for (let i = 0; i < N; i++) {
      const j = i * 3
      let k
      if (sweep === 'out') k = Math.hypot(from[j], from[j + 1]) * 4 + seeds[i] * 0.5
      else k = 0.5 + ((sweep === 'up' ? 1 : -1) * to[j + 1]) / 9 + to[j] / 40
      delay[i] = Math.min(1, Math.max(0, k * 0.75 + seeds[i] * 0.25)) * (1 - TRAVEL)
    }
    geo.attributes.aFrom.needsUpdate = geo.attributes.aTo.needsUpdate = geo.attributes.aDelay.needsUpdate = true
    alphaFrom = u.uAlpha.value
    alphaTo = stages[name].alpha
    duration = reduced ? 0.001 : seconds
    u.uMix.value = 0
    active = name
  }

  // The section nearest the middle of the screen. The small bias stops flicker.
  function nearestSection() {
    const c = window.scrollY + window.innerHeight / 2
    let best = null
    let bestDistance = Infinity
    for (const a of anchors) {
      const d = Math.abs(c - a.y) - (a.stage === active ? 40 : 0)
      if (d < bestDistance) [best, bestDistance] = [a.stage, d]
    }
    return best
  }

  // The intro: one dot, a burst, a greeting, then the globe.
  const script = [
    [0, () => morph('spark', 0.001)],
    [1.5, () => morph('burst', 1.3, 'out')],
    [2.7, () => morph('hello', 1.5)],
    [5, () => endIntro()],
  ]
  let step = 0

  function endIntro(quick) {
    if (introTime < 0) return
    introTime = -1
    u.uScale.value = 1
    morph(nearestSection(), quick ? 0.9 : 1.8)
    onIntroEnd?.()
  }

  function direct(dt) {
    introTime += dt
    while (step < script.length && introTime >= script[step][0]) script[step++][1]()
    if (introTime < 0) return
    // two heartbeats before the burst
    const beat = (at) => Math.exp(-((introTime - at) ** 2) * 130)
    u.uScale.value = introTime < 1.5 ? 1 + (beat(0.55) + beat(1.0)) * 2.2 : 1
  }

  function follow(dt) {
    const next = nearestSection()
    if (next !== candidate) [candidate, candidateFor] = [next, 0]
    else candidateFor += dt
    // wait a beat, so a fast scroll does not visit every shape on the way
    if (next !== active && (candidateFor > 0.09 || !active)) {
      const down = anchors.findIndex((a) => a.stage === next) > anchors.findIndex((a) => a.stage === active)
      morph(next, 1.5, down ? 'down' : 'up')
    }
  }

  // where each section's middle sits on the page
  function measure() {
    anchors = [...document.querySelectorAll('[data-stage]')].map((el) => {
      const box = el.getBoundingClientRect()
      return { stage: el.dataset.stage, y: box.top + window.scrollY + box.height / 2 }
    })
  }

  const euler = new THREE.Euler()
  const m4 = new THREE.Matrix4()
  let spinAngle = 0
  const yawPitch = { x: 0, y: 0 }

  function rotation(stage, target, time) {
    let x = 0
    let y = 0
    if (stage.spin) y = spinAngle * stage.spin
    if (stage.sway && !reduced) {
      y = Math.sin(time * 0.6) * 0.35 + pointer.x * 0.25
      x = -pointer.y * 0.15
    }
    if (stage.drag) {
      y = drag.x + spinAngle * 0.12
      x = drag.y
    }
    if (stage.illusion) {
      x = yawPitch.x
      y = yawPitch.y
    }
    target.setFromMatrix4(m4.makeRotationFromEuler(euler.set(x, y, 0)))
  }

  const clock = new THREE.Clock()
  let raf
  function tick() {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(clock.getDelta(), 0.05)
    const time = (u.uTime.value += dt)
    if (!reduced) spinAngle += dt
    u.uRipple.value = Math.min(1, u.uRipple.value + dt * 1.1)
    u.uMix.value = Math.min(1, u.uMix.value + dt / duration)
    if (introTime >= 0) direct(dt)
    else follow(dt)
    const stage = stages[active]

    // Hidden name: the further the pointer is from the sweet spot, the more it turns.
    const dx = pointer.x - SWEET.x
    const dy = pointer.y - SWEET.y
    const dist = Math.hypot(dx, dy)
    const solved = revealed || dist < 0.12
    const goalX = solved ? 0 : -dy * 0.7
    const goalY = solved ? 0 : dx * 0.9
    const k = 1 - Math.exp(-dt * 6)
    yawPitch.x += (goalX - yawPitch.x) * k
    yawPitch.y += (goalY - yawPitch.y) * k

    rotation(stage, u.uRot.value, time)
    u.uOff.value.fromArray(stage.off)
    u.uFlow.value = stage.flow || 0
    u.uAlpha.value = alphaFrom + (alphaTo - alphaFrom) * u.uMix.value
    renderer.render(scene, camera)

    onFrame({
      alignment: solved ? 100 : Math.round(Math.max(0, 1 - dist / 1.6) * 99),
      // screen positions of the skill cluster centres, for the labels
      labels: CLUSTER_CENTRES.map((p) => {
        const stage = stages.skills
        const v = new THREE.Vector3(...p).multiplyScalar(stage.radius)
        const m = new THREE.Matrix3()
        rotation(stage, m, time)
        v.applyMatrix3(m)
        const depth = v.z
        v.add(new THREE.Vector3().fromArray(stage.off)).project(camera)
        return { x: ((v.x + 1) / 2) * host.clientWidth, y: ((1 - v.y) / 2) * host.clientHeight, front: depth > 0 }
      }),
    })
  }

  const move = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    // A finger dragging up or down scrolls the page, so on touch screens only the
    // sideways position counts towards solving the hidden name.
    pointer.y = e.pointerType === 'touch' ? SWEET.y : 1 - (e.clientY / window.innerHeight) * 2
    if (e.pointerType === 'mouse') u.uPointer.value.set(pointer.x, pointer.y)
    if (drag.down) {
      drag.x += (e.clientX - drag.lastX) * 0.008
      drag.y = Math.max(-1, Math.min(1, drag.y + (e.clientY - drag.lastY) * 0.005))
      drag.lastX = e.clientX
      drag.lastY = e.clientY
    }
  }
  const down = (e) => {
    move(e)
    u.uClick.value.set(pointer.x, pointer.y)
    u.uRipple.value = reduced ? 1 : 0
    if (e.target.closest('a, button')) return
    Object.assign(drag, { down: true, lastX: e.clientX, lastY: e.clientY })
  }
  const up = () => (drag.down = false)

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerdown', down)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)

  // Rebuild only when the width changes; phone toolbars change the height while scrolling.
  let width = window.innerWidth
  let timer
  const resize = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      // touch screens change height as the toolbar slides; that needs no rebuild
      if (window.innerWidth === width && window.matchMedia('(pointer: coarse)').matches) return
      width = window.innerWidth
      layout()
    }, 200)
  }
  window.addEventListener('resize', resize)
  const observer = new ResizeObserver(measure)

  layout()
  observer.observe(document.querySelector('main'))
  tick()

  return {
    skipIntro: () => endIntro(true),
    reveal: () => (revealed = !revealed),
    destroy() {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('resize', resize)
      geo.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
