import * as THREE from 'three'

// The burning sphere: a turning ball with wavy rings of fire orbiting it, on an
// axis whose top leans to the right. Nothing is thrown outwards.
// The same maths is written twice: in GLSL for drawing, and in JavaScript so that
// a transition can start from exactly where the dots are.

const LEAN = -0.35 // about 20 degrees, top to the right
const NOD = 0.38 // looking slightly down on the rings

export const BLAZE_GLSL = /* glsl */ `
  // moves one dot of the sphere or its rings; returns its brightness
  float blaze(inout vec3 p, float radius, float t) {
    float k = length(p) / radius;
    float light;
    float nod = ${NOD.toFixed(2)};
    if (k > 1.1) {
      // a ring dot: it orbits, and a wave travels along the ring
      float orbit = length(p.xz);
      float outer = step(1.42, orbit / radius);
      float a = atan(p.z, p.x) - t * (0.55 - 0.15 * outer);
      float wave = sin(a * 5.0 + t * 2.0 + outer * 2.0);
      float crest = pow(0.5 + 0.5 * sin(a * 2.0 - t * 1.4 + outer * 3.0), 3.0);
      orbit *= 1.0 + 0.025 * sin(a * 3.0 - t * 1.6);
      p = vec3(cos(a) * orbit, p.y * (0.5 + 1.5 * crest) + radius * 0.07 * wave, sin(a) * orbit);
      light = 0.25 + 1.5 * crest;
      nod += 0.14 * outer;
    } else {
      // the ball itself turns about the same axis, with bright patches on its skin
      vec3 d = p / length(p);
      float n = sin(d.x * 5.0 + t * 0.9) * sin(d.y * 7.0 - t * 1.1) * sin(d.z * 5.0 + t * 0.7)
        + 0.5 * sin(d.y * 12.0 + d.x * 4.0 + t * 1.5);
      float a = atan(p.z, p.x) - t * 0.3;
      float around = length(p.xz);
      p = vec3(cos(a) * around, p.y, sin(a) * around);
      light = 0.3 + 0.9 * smoothstep(-0.2, 1.0, n);
    }
    p.yz = vec2(p.y * cos(nod) - p.z * sin(nod), p.y * sin(nod) + p.z * cos(nod));
    float lean = ${LEAN.toFixed(2)};
    p.xy = vec2(p.x * cos(lean) - p.y * sin(lean), p.x * sin(lean) + p.y * cos(lean));
    // whatever is behind the ball is hidden by it
    if (p.z < -0.05 * radius && length(p.xy) < radius * 0.99) light *= 0.03;
    return light;
  }
`

export function blazeMove(v, radius, t) {
  let nod = NOD
  if (v.length() / radius > 1.1) {
    let orbit = Math.hypot(v.x, v.z)
    const outer = orbit / radius >= 1.42 ? 1 : 0
    const a = Math.atan2(v.z, v.x) - t * (0.55 - 0.15 * outer)
    const wave = Math.sin(a * 5 + t * 2 + outer * 2)
    const crest = Math.pow(0.5 + 0.5 * Math.sin(a * 2 - t * 1.4 + outer * 3), 3)
    orbit *= 1 + 0.025 * Math.sin(a * 3 - t * 1.6)
    v.set(Math.cos(a) * orbit, v.y * (0.5 + 1.5 * crest) + radius * 0.07 * wave, Math.sin(a) * orbit)
    nod += 0.14 * outer
  } else {
    const a = Math.atan2(v.z, v.x) - t * 0.3
    const around = Math.hypot(v.x, v.z)
    v.set(Math.cos(a) * around, v.y, Math.sin(a) * around)
  }
  const y = v.y * Math.cos(nod) - v.z * Math.sin(nod)
  const z = v.y * Math.sin(nod) + v.z * Math.cos(nod)
  const x = v.x * Math.cos(LEAN) - y * Math.sin(LEAN)
  v.set(x, v.x * Math.sin(LEAN) + y * Math.cos(LEAN), z)
}

// A smooth, quiet glow around the ball.
export function createHalo() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLevel: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uLevel;
      varying vec2 vUv;
      void main() {
        // the sphere's edge is at 0.5 of the square's half width
        float d = length(vUv) * 2.0;
        float outside = exp(-max(d - 1.0, 0.0) * 6.0);
        float inside = 0.12 + 0.88 * pow(min(d, 1.0), 5.0);
        float pulse = 0.93 + 0.07 * sin(uTime * 1.5);
        float glow = (d < 1.0 ? inside : outside) * smoothstep(2.0, 1.4, d) * pulse;
        gl_FragColor = vec4(vec3(1.0), glow * 0.38 * uLevel);
      }
    `,
    transparent: true,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material)
  mesh.renderOrder = -1
  return mesh
}
