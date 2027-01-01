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

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aSeed;
  uniform float uMix, uTime, uIntro, uSize, uFlowA, uFlowB, uAspect, uRipple;
  uniform mat3 uRotA, uRotB;
  uniform vec3 uOffA, uOffB;
  uniform vec2 uPointer, uClick;
  varying float vAlpha;

  vec3 flow(vec3 p, float on) {
    if (on > 0.5) p.z = mod(p.z + 24.0 + uTime * 3.0, 26.0) - 18.0;
    return p;
  }

  void main() {
    // each dot leaves at a slightly different moment
    float t = smoothstep(aSeed * 0.35, 0.65 + aSeed * 0.35, uMix);
    vec3 a = uRotA * flow(aFrom, uFlowA) + uOffA;
    vec3 b = uRotB * flow(aTo, uFlowB) + uOffB;
    vec3 p = mix(a, b, t);
    // swirl while travelling
    float s = sin(t * 3.14159);
    p.xy += vec2(sin(aSeed * 40.0 + uTime), cos(aSeed * 60.0 + uTime)) * s * 0.7;
    p *= uIntro;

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

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function createDots(host, { onFrame }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  const dpr = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  host.appendChild(renderer.domElement)

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const N = window.innerWidth < 800 ? 7000 : 18000
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.z = CAM_Z

  const geo = new THREE.BufferGeometry()
  const attr = () => new THREE.BufferAttribute(new Float32Array(N * 3), 3)
  geo.setAttribute('position', attr())
  geo.setAttribute('aFrom', attr())
  geo.setAttribute('aTo', attr())
  geo.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: N }, Math.random), 1))

  const u = {
    uMix: { value: 0 },
    uTime: { value: 0 },
    uIntro: { value: reduced ? 1 : 0 },
    uSize: { value: 2 * dpr },
    uAlpha: { value: 1 },
    uFlowA: { value: 0 },
    uFlowB: { value: 0 },
    uAspect: { value: 1 },
    uRipple: { value: 1 },
    uRotA: { value: new THREE.Matrix3() },
    uRotB: { value: new THREE.Matrix3() },
    uOffA: { value: new THREE.Vector3() },
    uOffB: { value: new THREE.Vector3() },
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
  let current = [null, null]
  const pointer = { x: 0, y: 0 }
  const drag = { x: 0, y: 0, down: false, lastX: 0, lastY: 0 }
  let revealed = false

  function layout() {
    const w = window.innerWidth
    const h = window.innerHeight
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    u.uAspect.value = w / h
    const vh = 2 * CAM_Z * Math.tan((25 * Math.PI) / 180)
    const vw = vh * camera.aspect
    const wide = camera.aspect > 1
    const side = wide ? [vw * 0.23, 0, 0] : [0, vh * 0.22, 0]
    const left = [-side[0], side[1], 0]
    const size = wide ? Math.min(vh * 0.62, vw * 0.4) : Math.min(vw * 0.75, vh * 0.36)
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
    measure()
    current = [null, null]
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
    u.uIntro.value = Math.min(1, u.uIntro.value + dt * 0.55 * (u.uIntro.value + 0.08) * 2)
    u.uRipple.value = Math.min(1, u.uRipple.value + dt * 1.1)

    const c = window.scrollY + window.innerHeight / 2
    let i = 0
    while (i < anchors.length - 2 && c >= anchors[i + 1].y) i++
    const from = anchors[i]
    const to = anchors[i + 1]
    const mix = smooth(0.22, 0.78, (c - from.y) / (to.y - from.y))
    const A = stages[from.stage]
    const B = stages[to.stage]
    if (current[0] !== A || current[1] !== B) {
      current = [A, B]
      geo.attributes.aFrom.array.set(A.pos)
      geo.attributes.aTo.array.set(B.pos)
      geo.attributes.aFrom.needsUpdate = geo.attributes.aTo.needsUpdate = true
    }

    // Hidden name: the further the pointer is from the sweet spot, the more it turns.
    const dx = pointer.x - SWEET.x
    const dy = pointer.y - SWEET.y
    const dist = Math.hypot(dx, dy)
    const solved = revealed || dist < 0.12
    const goalX = solved ? 0 : -dy * 0.7
    const goalY = solved ? 0 : dx * 0.9
    const ease = 1 - Math.exp(-dt * 6)
    yawPitch.x += (goalX - yawPitch.x) * ease
    yawPitch.y += (goalY - yawPitch.y) * ease

    u.uMix.value = mix
    rotation(A, u.uRotA.value, time)
    rotation(B, u.uRotB.value, time)
    u.uOffA.value.fromArray(A.off)
    u.uOffB.value.fromArray(B.off)
    u.uFlowA.value = A.flow || 0
    u.uFlowB.value = B.flow || 0
    u.uAlpha.value = A.alpha + (B.alpha - A.alpha) * mix
    renderer.render(scene, camera)

    onFrame({
      alignment: solved ? 100 : Math.round(Math.max(0, 1 - dist / 1.6) * 99),
      // screen positions of the skill cluster centres, for the labels
      labels: CLUSTER_CENTRES.map((p) => {
        const stage = stages.skills
        const r = stage.pos
        const radius = Math.hypot(r[0], r[1], r[2])
        const v = new THREE.Vector3(...p).multiplyScalar(radius)
        const m = new THREE.Matrix3()
        rotation(stage, m, time)
        v.applyMatrix3(m)
        const depth = v.z
        v.add(new THREE.Vector3().fromArray(stage.off)).project(camera)
        return { x: ((v.x + 1) / 2) * window.innerWidth, y: ((1 - v.y) / 2) * window.innerHeight, front: depth > 0 }
      }),
    })
  }

  const move = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = 1 - (e.clientY / window.innerHeight) * 2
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
      if (window.innerWidth === width && window.innerWidth < 800) return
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
