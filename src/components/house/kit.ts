// Pieces that build themselves. Every part is one InstancedMesh of boxes; a single number (p, 0 to 1) places them all in the shader.
import * as THREE from 'three'

export type Piece = { at: [number, number, number]; size: [number, number, number]; t?: number; from?: [number, number, number]; grow?: boolean; tint?: number }
export const world = { time: { value: 0 }, roof: { value: 0 }, green: { value: 0 } }

export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}

export const NOISE = `
float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .5*n3(p) + .3*n3(p*2.3+7.) + .2*n3(p*5.1+3.); }
`

// Surface textures made for this page: red and green hold the slope, blue holds light and dark.
const loader = new THREE.TextureLoader(), held = new Map<string, THREE.Texture>()
export function surface(name: string) {
  let t = held.get(name)
  if (!t) { t = loader.load(`/house/${name}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; held.set(name, t) }
  return t
}

// tex: which surface; tile: its size in metres; grain: how strong its light and dark is; bump: how strong its relief is; vary: every piece shows a different patch of it.
type Look = { color: string; tex: string; tile?: number; grain?: number; bump?: number; vary?: boolean; bevel?: number; joint?: string; rough?: number; metal?: number; settle?: number; glow?: string }

export class Part {
  mesh: THREE.InstancedMesh
  p = { value: 1 }
  clip = { value: 999 }
  material: THREE.MeshStandardMaterial
  constructor(pieces: Piece[], look: Look) {
    const g = new THREE.BoxGeometry(1, 1, 1), n = pieces.length, aT = new Float32Array(n), aFrom = new Float32Array(n * 4)
    pieces.forEach((q, i) => { aT[i] = q.t ?? 0; aFrom.set([...(q.from ?? [0, 0, 0]), q.grow ? 1 : 0], i * 4) })
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 1))
    g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(aFrom, 4))
    this.material = new THREE.MeshStandardMaterial({ color: look.color, roughness: look.rough ?? 0.9, metalness: look.metal ?? 0, emissive: look.glow ?? '#000' })
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
    const joint = new THREE.Color(look.joint ?? '#000'), mine = { uP: this.p, uClip: this.clip, uD: { value: look.settle ?? 0.12 }, uTex: { value: surface(look.tex) }, uGrain: { value: new THREE.Vector4(1 / (look.tile ?? 2), look.grain ?? 0.8, look.bump ?? 1, look.vary ? 1 : 0) }, uBevel: { value: look.bevel ?? 0.012 }, uJoint: { value: new THREE.Vector4(joint.r, joint.g, joint.b, look.joint ? 1 : 0) }, uRoof: world.roof }
    const patch = (sh: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, mine)
      sh.vertexShader = 'attribute float aT; attribute vec4 aFrom; uniform float uP, uD; varying vec3 vWp, vL, vS, vO, vAt;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        float k = clamp((uP * (1. + uD) - aT) / uD, 0., 1.), e = 1. - pow(1. - k, 3.);
        vL = position * sc; vS = sc; vO = normal; vAt = instanceMatrix[3].xyz;
        if (aFrom.w > .5) transformed.y = (transformed.y + .5) * e - .5;
        else { transformed *= smoothstep(0., .3, k); transformed += aFrom.xyz * (1. - e) / sc; }
        if (k <= 0.) transformed = vec3(0.);
        vWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;`)
      sh.fragmentShader = 'uniform float uClip, uRoof; uniform float uBevel; uniform vec4 uGrain, uJoint; uniform sampler2D uTex; varying vec3 vWp, vL, vS, vO, vAt;\n' + NOISE + sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vWp.y > uClip + .5 * (n3(vWp * 1.7) - .5)) discard;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 q = vAt + vL, fa = abs(vO), d = vS * .5 - abs(vL);
          vec2 uv = (fa.y > .5 ? q.xz : fa.x > .5 ? q.zy : q.xy) * uGrain.x + uGrain.w * vec2(h3(vAt * 7.3), h3(vAt * 5.1 + 3.));
          if (uGrain.w > .5 && vS.y < max(vS.x, vS.z)) uv = uv.yx;
          vec4 tx = texture2D(uTex, uv); float wide = texture2D(uTex, uv * .23 + .37).b;
          diffuseColor.rgb *= 1. + uGrain.y * (tx.b - .5 + .7 * (wide - .5)) * 2.;
          // edges are rounded off in the light, not in the shape
          float bv = min(uBevel, .3 * min(vS.x, min(vS.y, vS.z)));
          vec3 b3 = bv > 0. ? clamp(1. - d / bv, 0., 1.) : fa; b3 *= b3;
          vec3 nO = normalize(mix(vO, sign(vL) * max(b3, fa), step(1e-4, bv))); vec2 sl = (tx.rg * 2. - 1.) * uGrain.z; if (uGrain.w > .5 && vS.y < max(vS.x, vS.z)) sl = sl.yx;
          nO = normalize(nO + (fa.y > .5 ? vec3(sl.x, 0., sl.y) : fa.x > .5 ? vec3(0., sl.y, sl.x) : vec3(sl, 0.)));
          float m = max(min(d.x, d.y), min(max(d.x, d.y), d.z)), w = fwidth(m);
          diffuseColor.rgb = mix(diffuseColor.rgb, uJoint.rgb, uJoint.a * (1. - smoothstep(.007, .009 + w, m)));
          diffuseColor.rgb *= 1. - .38 * smoothstep(uClip - .9, uClip, vWp.y);
          vec2 in2 = smoothstep(vec2(6.2, 4.6), vec2(5.2, 3.6), abs(vWp.xz));
          diffuseColor.rgb *= 1. - .3 * uRoof * in2.x * in2.y * step(vWp.y, 6.7);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(nO, 0.)).xyz);')
    }
    this.material.onBeforeCompile = patch; depth.onBeforeCompile = patch
    this.material.customProgramCacheKey = () => 'part'; depth.customProgramCacheKey = () => 'part-depth'
    const m = this.mesh = new THREE.InstancedMesh(g, this.material, n), M = new THREE.Matrix4(), c = new THREE.Color()
    pieces.forEach((q, i) => {
      m.setMatrixAt(i, M.makeScale(...q.size).setPosition(...q.at))
      if (q.tint !== undefined) m.setColorAt(i, c.setScalar(q.tint))
    })
    m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false
  }
  set(p: number) { this.p.value = p; this.mesh.visible = p > 0.0005 }
}

/** Blockwork between two points. Holes are [from, to, bottom, top] in metres along the wall and above y0. */
export function wall(a: [number, number], b: [number, number], y0: number, y1: number, holes: number[][], block: [number, number], thick: number, bond: boolean, place: (u: number, y: number, x: number, z: number) => Partial<Piece>): Piece[] {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, rows = Math.round((y1 - y0) / block[1]), h = (y1 - y0) / rows, out: Piece[] = []
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) * h, here = holes.filter((q) => q[2] < y && y < q[3]), cuts = [...new Set([0, L, ...here.flatMap((q) => [q[0], q[1]])])].sort((m, n) => m - n)
    for (let i = 0; i < cuts.length - 1; i++) {
      const s = cuts[i], e = cuts[i + 1]
      if (here.some((q) => q[0] <= (s + e) / 2 && (s + e) / 2 <= q[1])) continue
      for (let p = s, step = bond && r % 2 ? block[0] / 2 : block[0]; p < e - 0.01; step = block[0]) {
        const q = Math.min(p + step, e), c = (p + q) / 2, x = a[0] + dx * c, z = a[1] + dz * c
        out.push({ at: [x, y0 + y, z], size: [Math.abs(dx) * (q - p) + Math.abs(dz) * thick, h, Math.abs(dz) * (q - p) + Math.abs(dx) * thick], ...place(c / L, y / (y1 - y0), x, z) })
        p = q
      }
    }
  }
  return out
}
