import * as THREE from 'three'
import * as shapes from './shapes'
import { introStages, LENGTH, script } from './intro'
import { BLAZE_GLSL, blazeMove, createHalo } from './blaze'

const CAM_Z = 24
// keeps the tunnel coming right up to the camera
const TUNNEL_SHIFT = CAM_Z - 10
// Where the pointer must be (-1..1) for the hidden name to line up.
const SWEET = { x: 0.45, y: -0.25 }

// one symbol per skill group, in the order they are listed
const SKILL_ICONS = ['code', 'layers', 'terminal', 'tree']

// A dot waits for its delay, then travels for this share of the whole move.
const TRAVEL = 0.6
const TWIST = 0.55
const LIFT = 1.1

// Blocks of words the dots must not compete with: on wide screens they fade behind these.
const QUIET = '.boot, .hero > *, .name > .eyebrow, .name-foot, .about > div:first-child, .club-role, .club-text, .club ul, .skill-list, .panel, .contact-body'
const QUIET_MAX = 10

// the way the paper plane points
const AHEAD = { x: 0.84, y: 0.54 }

const vertexShader = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute float aSeed;
  attribute float aDelay;
  uniform float uMix, uTime, uScale, uSize, uFlow, uAspect, uRipple;
  uniform float uBlaze, uRadius, uTwist, uBlazeTime, uAlive;
  uniform mat3 uRot;
  uniform vec3 uOff;
  uniform vec2 uPointer, uClick, uViewport;
  uniform float uStream, uSpan;
  uniform vec4 uQuiet[QUIET_MAX]; // middle x, y and half width, height, in screen pixels
  varying float vAlpha;

${BLAZE_GLSL}
  void main() {
    float t = clamp((uMix - aDelay) / ${TRAVEL.toFixed(2)}, 0.0, 1.0);
    t = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;

    vec3 target = aTo;
    if (uFlow > 0.5) target.z = mod(target.z + 24.0 + uTime * 3.0, 26.0) - 18.0 + ${TUNNEL_SHIFT.toFixed(1)};
    float light = 1.0;
    if (uBlaze > 0.5) light = blaze(target, uRadius, uBlazeTime);
    if (uAlive > 0.5) {
      // the logo breathes: a slow wave runs through it, and a glint sweeps across
      target.y += 0.04 * sin(target.x * 1.8 - uBlazeTime * 2.2);
      target.xy += 0.014 * vec2(sin(uBlazeTime * 1.9 + aSeed * 40.0), cos(uBlazeTime * 1.6 + aSeed * 63.0));
      float glint = pow(max(0.0, sin((target.x + target.y * 0.6) * 0.8 - uBlazeTime * 1.7)), 14.0);
      light = 0.8 + 1.1 * glint;
    }
    target = uRot * target + uOff;

    // while a message is on its way, some dots rush past the plane as streaks of wind
    if (uStream > 0.001 && fract(aSeed * 13.0) < 0.16) {
      vec2 ahead = vec2(AHEAD_X, AHEAD_Y);
      float lane = floor(fract(aSeed * 91.0) * 6.0);
      float gone = fract(uTime * (0.9 + 0.12 * mod(lane, 3.0)) + lane * 0.37);
      float along = 0.7 - gone * 2.6 - fract(aSeed * 517.0) * 0.38;
      float across = (lane - 2.5) * 0.36;
      vec3 wind = uOff + vec3((ahead * along + vec2(-ahead.y, ahead.x) * across) * uSpan, 0.0);
      target = mix(target, wind, uStream);
      light *= mix(1.0, sin(gone * 3.14159) * 1.3, uStream);
    }

    // all dots curve the same way, so a change reads as one flowing movement
    vec3 p = mix(aFrom, target, t);
    float s = sin(t * 3.14159265);
    float a = s * uTwist;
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
    gl_PointSize = uSize * (0.6 + aSeed) * clamp(${CAM_Z.toFixed(1)} / clip.w, 0.5, 2.5);
    vAlpha = (0.45 + 0.55 * fract(aSeed * 7.0)) * smoothstep(0.3, 2.5, clip.w) * mix(1.0, light, t);

    vec2 px = (clip.xy / clip.w * vec2(0.5, -0.5) + 0.5) * uViewport;
    float clear = 1.0;
    for (int i = 0; i < QUIET_MAX; i++) {
      vec2 out2 = max(abs(px - uQuiet[i].xy) - uQuiet[i].zw, 0.0);
      clear = min(clear, smoothstep(0.0, 56.0, length(out2)));
    }
    vAlpha *= mix(0.1, 1.0, clear);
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

export function createDots(host, { onFrame, intro, ready, onIntroStep, onIntroEnd, logo }) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  const dpr = Math.min(window.devicePixelRatio, 2)
  renderer.setPixelRatio(dpr)
  host.appendChild(renderer.domElement)

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // fewer dots on phones, whichever way they are held
  const N = Math.min(window.innerWidth, window.innerHeight) < 600 ? 7000 : 18000
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 200)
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
    uBlaze: { value: 0 },
    uBlazeTime: { value: 0 },
    uRadius: { value: 1 },
    uTwist: { value: TWIST },
    uAlive: { value: 0 },
    uAspect: { value: 1 },
    uRipple: { value: 1 },
    uRot: { value: new THREE.Matrix3() },
    uOff: { value: new THREE.Vector3() },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uClick: { value: new THREE.Vector2(9, 9) },
    uViewport: { value: new THREE.Vector2(1, 1) },
    uStream: { value: 0 },
    uSpan: { value: 1 },
    uQuiet: { value: Array.from({ length: QUIET_MAX }, () => new THREE.Vector4(-9999, -9999, 0, 0)) },
  }
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    defines: { QUIET_MAX, AHEAD_X: AHEAD.x.toFixed(2), AHEAD_Y: AHEAD.y.toFixed(2) },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  })
  const points = new THREE.Points(geo, material)
  points.frustumCulled = false
  scene.add(points)
  const halo = createHalo()
  scene.add(halo)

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
  let group = 0 // which skill group is picked
  let revealed = false
  // the contact plane's journey: it cruises while sending, leaves, and comes back as a tick
  const CRUISE = 1.4 // the least time the plane is seen sending
  let mail = null // { state, at }
  let dotSize = 2 * dpr

  function layout() {
    // the host is as tall as the screen with the phone's toolbar hidden
    const w = host.clientWidth
    const h = host.clientHeight
    renderer.setSize(w, h, false)
    u.uViewport.value.set(w, h)
    // dots grow together with the text on large screens
    const textScale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 17
    dotSize = 2 * dpr * Math.max(1, textScale)
    camera.aspect = w / h
    // a fixed visible height, whatever the camera distance
    camera.fov = (2 * Math.atan(4.663 / CAM_Z) * 180) / Math.PI
    camera.updateProjectionMatrix()
    u.uAspect.value = w / h
    const vh = 9.326
    const vw = vh * camera.aspect
    const wide = camera.aspect > 1
    const side = wide ? [vw * 0.23, 0, 0] : [0, vh * 0.24, 0]
    const left = [-side[0], side[1], 0]
    const size = wide ? Math.min(vh * 0.62, vw * 0.4) : Math.min(vw * 0.72, vh * 0.3)
    const r = size * 0.55
    const names = ['leaf', 'bolt', 'wave', 'question']
    stages = {
      hero: {
        pos: shapes.sun(N, r * 0.74),
        off: wide ? [vw * 0.255, 0, 0] : [0, vh * 0.16, 0],
        blaze: true,
        radius: r * 0.74,
        alpha: 0.9,
      },
      name: { pos: shapes.hiddenName(N, 'AAKASHRAJ', vw * 0.86, CAM_Z), off: [0, 0, 0], illusion: true, alpha: 0.9 },
      // quiet dust behind the heatmap, so the figures stay easy to read
      github: { pos: shapes.field(N, vw * 0.8, vh * 0.8), off: [0, 0, 0], alpha: 0.14 },
      journey: { pos: shapes.tunnel(N), off: [0, 0, 0], flow: reduced ? 0 : 1, alpha: 0.5 },
      // beside the words on wide screens; tall screens leave it a space of its own (below)
      contact: {
        pos: shapes.paperPlane(N, Math.min(vh * 0.27, vw * 0.16)),
        off: [vw * 0.25, 0.1, 0],
        sway: true,
        alive: true,
        alpha: 0.5,
      },
    }
    names.forEach((name, i) => {
      stages[name] = { pos: shapes.icon(N, name, size), off: i % 2 && wide ? left : side, sway: true, alpha: 0.85 }
    })
    // the club logo sits wherever the page leaves room for it, and scrolls with it
    const slot = document.querySelector('[data-logo]').getBoundingClientRect()
    stages.about = {
      pos: shapes.logo(N, logo, (slot.width * vh) / h),
      off: [0, 0, 0],
      follow: '[data-logo]',
      alpha: 0.6,
    }
    // the GitHub mark beside the heatmap, on screens that have room for it
    const mark = document.querySelector('[data-mark]').getBoundingClientRect()
    if (mark.width)
      stages.github = { pos: shapes.githubMark(N, (mark.width * vh) / h), off: [0, 0, 0], follow: '[data-mark]', alpha: 0.35 }
    const space = document.querySelector('[data-plane]').getBoundingClientRect()
    if (space.height) {
      const size = Math.min((space.height * vh) / h / 1.95, vw * 0.34)
      Object.assign(stages.contact, {
        pos: shapes.paperPlane(N, size),
        off: [0, 0, 0],
        follow: '[data-plane]',
        // the plane and its trail are not centred on their own origin
        nudge: [size * 0.25, size * 0.3],
      })
    }
    const plane = stages.contact
    const tickSize = space.height ? Math.min((space.height * vh) / h / 1.15, vw * 0.5) : Math.min(vh * 0.45, vw * 0.3)
    stages.tick = { ...plane, pos: shapes.tick(N, tickSize), off: [...plane.off], nudge: null, sway: false, alpha: 0.8 }
    stages.contact.size = space.height ? Math.min((space.height * vh) / h / 1.95, vw * 0.34) : Math.min(vh * 0.27, vw * 0.16)
    SKILL_ICONS.forEach((name, i) => {
      stages[`skill${i}`] = { pos: shapes.icon(N, name, size), off: side, sway: true, alpha: 0.85 }
    })
    const wordWidth = Math.min(vw * 0.8, vh * 1.5)
    stages.hello = { pos: shapes.word(N, 'HELLO.', wordWidth), off: [0, 0, 0], alpha: 1 }
    const opening = introStages(N, vw, vh)
    Object.assign(stages, opening)
    // the blocks keep their own dot order, or the pieces would not match up
    for (const stage of Object.values(stages)) if (!stage.exact) stage.pos = shapes.ordered(stage.pos, CAM_Z)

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
  function morph(name, seconds, sweep = 'down', twist = TWIST) {
    place(stages[name])
    const from = geo.attributes.aFrom.array
    const to = geo.attributes.aTo.array
    const delay = geo.attributes.aDelay.array
    if (active) {
      const flowing = u.uFlow.value > 0.5
      for (let i = 0; i < N; i++) {
        const j = i * 3
        const t = ease(Math.min(1, Math.max(0, (u.uMix.value - delay[i]) / TRAVEL)))
        v.set(to[j], to[j + 1], to[j + 2])
        if (flowing) v.z = ((((v.z + 24 + u.uTime.value * 3) % 26) + 26) % 26) - 18 + TUNNEL_SHIFT
        if (u.uBlaze.value > 0.5) blazeMove(v, u.uRadius.value, u.uBlazeTime.value)
        if (u.uAlive.value > 0.5) {
          const time = u.uBlazeTime.value
          v.y += 0.04 * Math.sin(v.x * 1.8 - time * 2.2)
          v.x += 0.014 * Math.sin(time * 1.9 + seeds[i] * 40)
          v.y += 0.014 * Math.cos(time * 1.6 + seeds[i] * 63)
        }
        v.applyMatrix3(u.uRot.value).add(u.uOff.value)
        const x = from[j] + (v.x - from[j]) * t
        const y = from[j + 1] + (v.y - from[j + 1]) * t
        const s = Math.sin(t * Math.PI)
        const a = s * u.uTwist.value
        from[j] = x * Math.cos(a) - y * Math.sin(a)
        from[j + 1] = x * Math.sin(a) + y * Math.cos(a)
        from[j + 2] += (v.z - from[j + 2]) * t + s * LIFT * seeds[i]
      }
    } else {
      // first appearance: every dot starts at one point, the heart of the shape
      const [ox, oy] = stages[name].off
      for (let i = 0; i < N; i++) {
        const r = 0.06 * Math.cbrt(Math.random())
        const a = Math.random() * Math.PI * 2
        from.set([ox + Math.cos(a) * r, oy + Math.sin(a) * r, 0], i * 3)
      }
    }
    const birth = !active
    u.uTwist.value = birth ? 0 : twist
    to.set(stages[name].pos)
    // the order in which dots set off: a wave across the screen, or outwards
    for (let i = 0; i < N; i++) {
      const j = i * 3
      let k
      if (birth) k = seeds[i]
      else if (sweep === 'out') k = Math.hypot(from[j], from[j + 1]) * 4 + seeds[i] * 0.5
      else k = 0.5 + ((sweep === 'up' ? 1 : -1) * to[j + 1]) / 9 + to[j] / 40
      delay[i] = Math.min(1, Math.max(0, k * 0.75 + seeds[i] * 0.25)) * (1 - TRAVEL)
    }
    geo.attributes.aFrom.needsUpdate = geo.attributes.aTo.needsUpdate = geo.attributes.aDelay.needsUpdate = true
    alphaFrom = birth ? 1 : u.uAlpha.value
    alphaTo = stages[name].alpha
    duration = reduced ? 0.001 : seconds
    u.uMix.value = 0
    active = name
  }

  // the skills section shows whichever group is picked
  const shapeFor = (section) => (section === 'skills' ? `skill${group}` : section)
  const sectionOf = (shape) => (shape?.startsWith('skill') ? 'skills' : shape === 'tick' ? 'contact' : shape)
  // for a few seconds after the plane has gone, the dots show a tick instead
  const arrived = () => mail?.state === 'sent' && u.uTime.value - mail.at > 0.8 && u.uTime.value - mail.at < 4

  // The section nearest the middle of the screen. The small bias stops flicker.
  function nearestSection() {
    const c = window.scrollY + window.innerHeight / 2
    let best = null
    let bestDistance = Infinity
    for (const a of anchors) {
      const d = Math.max(a.from - c, c - a.to, 0) - (a.stage === sectionOf(active) ? 40 : 0)
      if (d < bestDistance) [best, bestDistance] = [a.stage, d]
    }
    return best
  }

  let step = 0
  // the intro doubles as the loader: it cannot finish until everything has arrived
  let loaded = false
  let skipping = false
  ready.then(() => (loaded = true))
  const freeAt = script.findIndex(([, shape]) => shape === 'cube')
  const helloAt = script.findIndex(([, shape]) => shape === 'hello')

  function endIntro(quick) {
    if (introTime < 0) return
    introTime = -1
    morph(shapeFor(nearestSection()), quick ? 0.9 : 1.8)
    onIntroEnd?.()
  }

  function direct(dt) {
    introTime += dt
    if (skipping && loaded) return endIntro(true)
    // still loading: let the free dots go round their shapes again
    if (!loaded && step === helloAt && introTime >= script[helloAt][0]) [step, introTime] = [freeAt, script[freeAt][0]]
    while (step < script.length && introTime >= script[step][0]) {
      const [, shape, seconds, sweep, twist, caption] = script[step++]
      morph(shape, seconds, sweep, twist)
      if (caption) onIntroStep?.(caption, script[step]?.[0] / LENGTH || 1)
    }
    if (introTime >= LENGTH) endIntro()
  }

  function follow(dt) {
    let next = shapeFor(nearestSection())
    if (next === 'contact' && arrived()) next = 'tick'
    if (next !== candidate) [candidate, candidateFor] = [next, 0]
    else candidateFor += dt
    // wait a beat, so a fast scroll does not visit every shape on the way
    if (next !== active && (candidateFor > 0.09 || !active)) {
      const at = (shape) => anchors.findIndex((a) => a.stage === sectionOf(shape))
      const within = sectionOf(next) === sectionOf(active)
      morph(next, !active ? 2.2 : within ? 1.1 : 1.5, at(next) >= at(active) ? 'down' : 'up')
    }
  }

  // where the spaces left for logos are on the page
  const slots = {}
  function place(stage) {
    if (!stage.follow) return
    const unit = 9.326 / host.clientHeight
    const slot = slots[stage.follow]
    stage.off[0] = (slot.x - host.clientWidth / 2) * unit + (stage.nudge?.[0] || 0)
    stage.off[1] = (host.clientHeight / 2 - (slot.y - window.scrollY)) * unit + (stage.nudge?.[1] || 0)
  }

  // tell the shader where the words are on screen right now
  let words = []
  function hush() {
    let used = 0
    if (window.innerWidth > 900) {
      for (const el of words) {
        // while the intro runs, the page's own text is still hidden
        if (introTime >= 0 && !el.matches('.boot')) continue
        const r = el.getBoundingClientRect()
        if (!r.width || r.bottom < 0 || r.top > window.innerHeight) continue
        u.uQuiet.value[used].set(r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2)
        if (++used === QUIET_MAX) break
      }
    }
    for (let i = used; i < QUIET_MAX; i++) u.uQuiet.value[i].set(-9999, -9999, 0, 0)
  }

  // where each section's middle sits on the page
  function measure() {
    words = [...document.querySelectorAll(QUIET)]
    for (const name of ['[data-logo]', '[data-mark]', '[data-plane]']) {
      const space = document.querySelector(name).getBoundingClientRect()
      slots[name] = { x: space.left + space.width / 2, y: space.top + window.scrollY + space.height / 2 }
    }
    // sections hidden on this screen have no height and take no part
    anchors = [...document.querySelectorAll('[data-stage]')].filter((el) => el.offsetHeight).map((el) => {
      const box = el.getBoundingClientRect()
      // a section taller than the screen counts for its whole length
      const half = Math.min(box.height, window.innerHeight) / 2
      const top = box.top + window.scrollY
      return { stage: el.dataset.stage, from: top + half, to: top + box.height - half }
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
    if (stage.illusion) {
      x = yawPitch.x
      y = yawPitch.y
    }
    target.setFromMatrix4(m4.makeRotationFromEuler(euler.set(x, y, 0)))
  }

  // moves the plane for the current stage of sending, always nose first
  function fly(time, off) {
    if (!mail) return
    const t = time - mail.at
    let forward = 0 // how far along its own heading
    let side = 0
    if (mail.state === 'sending' || (mail.state === 'sent' && t < 0)) {
      // settles back, then rides the air with a slow bob
      const since = time - mail.from
      const settle = Math.min(1, since / 0.5)
      forward = (-0.25 + Math.sin(since * 2.6) * 0.09) * settle
      side = Math.sin(since * 4.2) * 0.05 * settle
    } else if (mail.state === 'sent' && t < 1.4) {
      // a short draw back, then away
      forward = t < 0.3 ? -0.25 - Math.sin((t / 0.3) * (Math.PI / 2)) * 0.35 : -0.6 + ((t - 0.3) / 0.6) ** 3 * 16
    } else if (mail.state === 'failed' && t < 1.2) {
      // loses height for a moment, and recovers
      off.y -= Math.sin((t / 1.2) * Math.PI) * 0.35
    }
    off.x += AHEAD.x * forward - AHEAD.y * side
    off.y += AHEAD.y * forward + AHEAD.x * side
  }

  const frames = new THREE.Timer()
  frames.connect(document) // no big jump after the tab has been hidden
  let raf
  function tick() {
    raf = requestAnimationFrame(tick)
    frames.update()
    const dt = Math.min(frames.getDelta(), 0.05)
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

    // the intro's blocks use fat dots, so that they fill in solid
    u.uSize.value += (dotSize * (stage.dot || 1) - u.uSize.value) * (1 - Math.exp(-dt * 7))
    place(stage)
    rotation(stage, u.uRot.value, time)
    u.uOff.value.fromArray(stage.off)
    if (active === 'contact') fly(time, u.uOff.value)
    const windy = active === 'contact' && (mail?.state === 'sending' || (mail?.state === 'sent' && time - mail.at < 0.9))
    u.uStream.value += ((windy ? 1 : 0) - u.uStream.value) * (1 - Math.exp(-dt * 5))
    if (stage.size) u.uSpan.value = stage.size
    u.uFlow.value = stage.flow || 0
    u.uBlaze.value = stage.blaze ? 1 : 0
    if (stage.radius) u.uRadius.value = stage.radius
    u.uBlazeTime.value = reduced ? 0 : time
    u.uAlive.value = (stage.follow || stage.alive) && !reduced ? 1 : 0

    // the glow rises as the sphere forms and dies away when the dots leave
    const glow = stage.blaze ? u.uMix.value ** 2 : 0
    halo.material.uniforms.uLevel.value += (glow - halo.material.uniforms.uLevel.value) * (1 - Math.exp(-dt * 5))
    halo.material.uniforms.uTime.value = u.uBlazeTime.value
    halo.position.fromArray(stages.hero.off)
    halo.scale.setScalar(stages.hero.radius * 4 * u.uScale.value)
    u.uAlpha.value = alphaFrom + (alphaTo - alphaFrom) * u.uMix.value
    hush()
    renderer.render(scene, camera)

    onFrame({
      alignment: solved ? 100 : Math.round(Math.max(0, 1 - dist / 1.6) * 99),
    })
  }

  const move = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    // A finger dragging up or down scrolls the page, so on touch screens only the
    // sideways position counts towards solving the hidden name.
    pointer.y = e.pointerType === 'touch' ? SWEET.y : 1 - (e.clientY / window.innerHeight) * 2
    if (e.pointerType === 'mouse') u.uPointer.value.set(pointer.x, pointer.y)
  }
  const down = (e) => {
    move(e)
    u.uClick.value.set(pointer.x, pointer.y)
    u.uRipple.value = reduced ? 1 : 0
  }

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerdown', down)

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
    skipIntro: () => {
      if (loaded) endIntro(true)
      else skipping = true
    },
    setGroup: (i) => (group = i),
    reveal: () => (revealed = !revealed),
    // 'sending', 'sent' or 'failed'; answers with the seconds until the plane is done
    post: (state) => {
      if (reduced) return 0
      const now = u.uTime.value
      const from = mail?.state === 'sending' ? mail.from : now
      // even a quick reply lets the plane be seen on its way first
      const wait = state === 'sent' && mail?.state === 'sending' ? Math.max(0, CRUISE - (now - from)) : 0
      mail = { state, from, at: now + wait }
      return state === 'sent' ? wait + 1.4 : 0
    },
    destroy() {
      cancelAnimationFrame(raf)
      frames.dispose()
      clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('resize', resize)
      geo.dispose()
      material.dispose()
      halo.geometry.dispose()
      halo.material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
