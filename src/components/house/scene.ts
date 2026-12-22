// A two-storey Lahore house, its plot, the truck and one day. Metres, y up, the street is at +z. Same plan as the Blender model.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { branches, fittings, garden, mixer, rooms, sprig, street } from './extras'
import { Part, Piece, NOISE, drawn, rng, surface, wall, world } from './kit'
import { createSky, Mood } from './sky'
import { createPerson } from './people'
import { BED, LAYERS, TAIL, createTruck, slot } from './truck'

type V3 = [number, number, number]
const XS = [-6, -2, 2, 6], ZS = [-4.4, 0, 4.4], F0 = 0.45, F1 = 3.65, F2 = 6.85
const BAGS = 72, STACKS = [[-11.4, 10.3], [-8.9, 10.3]], STOP = -4.5, LANE = 15.8, MIXER: V3 = [-6.6, 0, 8.6]
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (x: number, a: number, b: number) => clamp((x - a) / (b - a))
const ease = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

// One bad pixel would be spread over the whole screen by the glow, so drop it at the source.
THREE.ShaderChunk.opaque_fragment += '\nif (!(dot(gl_FragColor.rgb, vec3(1.)) < 1e4)) gl_FragColor.rgb = vec3(0.);\n'

// Where the camera is as the story moves: [time, x, y, z, look x, look y, look z]
const PATH = [
  [0, -13, 3.3, 20.5, -1.4, 3.5, 0], [0.9, -17.5, 5, 22, -5, 0.8, 4], [1.1, 6.6, 1.6, 27.6, -3.8, 2.5, 15.4], [1.24, 3.4, 1.9, 26.6, -4.2, 2.3, 15.2], [1.42, -17.6, 4.4, 24.6, -9.2, 1.7, 13.4], [1.76, -18.6, 3.7, 21.6, -9.4, 1.35, 12.6], [1.95, -14.5, 3.4, 20, -7, 0.8, 7],
  [2.35, -10.5, 6.5, 13, -1, 0, 1], [2.95, -7, 3.2, 12.5, 1, 0.8, 0], [3.45, 8, 1.7, 15, 0, 3.6, 0], [3.95, 16, 8.5, 15, 0, 3.8, 0],
  [4.4, 12.5, 2.2, 12, 2.5, 3.4, 2], [4.95, 1, 10, 20, 0, 3.4, 0], [5.45, -14, 5.2, 14.5, -2, 3.6, 1], [5.95, -12.5, 3.6, 20, -1.2, 3.4, 0],
  [6.28, -1.6, 2.6, 20, -0.4, 3.3, 0], [6.55, -0.3, 1.9, 18.2, -0.2, 3, 0], [6.95, -0.7, 1.75, 13.4, 0, 2.6, 0], [7.3, -13.5, 4.6, 20, 0, 3.3, 0], [9, -13.5, 4.6, 20, 0, 3.3, 0],
]
function along(t: number, out: number[]) {
  let i = 0
  while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++
  const a = PATH[i], b = PATH[i + 1], h = b[0] - a[0], k = clamp((t - a[0]) / h), before = PATH[i - 1], after = PATH[i + 2]
  for (let c = 1; c < 7; c++) {
    const ma = before ? (b[c] - before[c]) / (b[0] - before[0]) : 0, mb = after ? (after[c] - a[c]) / (after[0] - a[0]) : 0, k2 = k * k, k3 = k2 * k
    out[c - 1] = (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * h * ma + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * h * mb
  }
}

// The day, by place in the story
const DAY: [number, Mood][] = [[0, 'dusk'], [0.1, 'dusk'], [0.5, 'late'], [0.95, 'dawn'], [2.2, 'dawn'], [3.2, 'noon'], [4.4, 'noon'], [5.4, 'late'], [6, 'late'], [6.55, 'dusk'], [7, 'dusk']]

export type Frame = { t: number; blocks: number; ready: boolean; night: number }
export type House = Awaited<ReturnType<typeof createHouse>>

export async function createHouse(canvas: HTMLCanvasElement, { small, calm }: { small: boolean; calm: boolean }) {
  // the build is split into short pieces so a phone can still scroll and paint while it runs
  const rest = () => new Promise<void>((go) => setTimeout(go, 0))
  const android = /Android/i.test(navigator.userAgent)   // most Android phones share graphics memory with everything else
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: small, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.4, 1700), sky = createSky(renderer, scene, android ? 1024 : small ? 1536 : 4096)
  const R = rng(4), r = (a: number, b: number) => a + (b - a) * R()
  const add = (p: Part, cast = true) => { p.mesh.castShadow = cast; scene.add(p.mesh); return p }
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, more: Partial<Piece> = {}): Piece => ({ at: [x, y, z], size: [sx, sy, sz], ...more })
  const concrete = { color: '#aaa59b', tex: 'concrete', tile: 2.4, bevel: 0 }
  const steel = { color: '#6d4434', tex: 'rough', tile: 0.5, rough: 0.6, metal: 0.4, settle: 0.2, bevel: 0 }
  const ply = { color: '#b98a55', tex: 'wood', tile: 1.3, vary: true, rough: 0.8 }
  const bronze = { color: '#2b2520', tex: 'plaster', bump: 0.15, rough: 0.38, metal: 0.55, settle: 0.3, bevel: 0.008 }

  // ---- ground: bare earth that turns to lawn, and the street
  const gm = new THREE.MeshStandardMaterial({ roughness: 0.97 })
  gm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGreen: world.green, uRoof: world.roof, uSoil: { value: surface('soil') }, uTar: { value: surface('asphalt') } })
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = position;')
    sh.fragmentShader = 'uniform float uGreen, uRoof; uniform sampler2D uSoil, uTar; varying vec3 vWp;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float a = fbm(vWp * .22), b = fbm(vWp * 1.9), c = n3(vWp * 9.);
      vec4 s1 = texture2D(uSoil, vWp.xz / 2.6), s2 = texture2D(uSoil, vWp.zx / 7.3 + .4), t1 = texture2D(uTar, vWp.xz / 1.7);
      vec3 soil = mix(vec3(.36, .225, .13), vec3(.57, .41, .26), clamp(a * .7 + b * .4, 0., 1.)) * (1. + 1.5 * (s1.b - .5) + .9 * (s2.b - .5));
      float rut = smoothstep(.35, .1, abs(abs(vWp.z - ${LANE}) - 1.)); 
      float lawn = step(vWp.z, 12.7) * step(abs(vWp.x), 17.) * step(-9., vWp.z);
      float grown = lawn * smoothstep(.0, .12, uGreen * 1.2 - length(vWp.xz) / 26. + .1 * b - .05);
      vec3 turf = mix(vec3(.10, .15, .035), vec3(.17, .23, .065), b) * (.7 + .6 * c);
      float road = smoothstep(13.35, 13.45, vWp.z) * smoothstep(20.6, 20.2, vWp.z - .4 * b);
      vec3 tar = vec3(.155, .148, .14) * (1. + 1.3 * (t1.b - .5)) * (1. + .5 * (a - .5)) * (1. + .22 * rut); tar = mix(tar, soil * .8, smoothstep(.62, .8, b) * .5);
      tar = mix(tar, vec3(.62, .58, .5), step(abs(vWp.z - 17.), .06) * step(.45, fract(vWp.x / 3.)) * smoothstep(.3, .6, b + .15) * .8);
      soil = mix(soil, tar, road);
      vec2 dent = mix((s1.rg * 2. - 1.) * 1.1 + (s2.rg * 2. - 1.) * .6, (t1.rg * 2. - 1.) * .7, road) * (1. - grown * .8);
      diffuseColor.rgb = mix(soil, turf, grown);
      float base = smoothstep(1.6, 0., max(abs(vWp.x) - 6.4, abs(vWp.z) - 4.8)); diffuseColor.rgb *= 1. - .35 * base * uRoof;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(normalize(vec3(dent.x, 1., dent.y)), 0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(.97, .8, road);')
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), gm)
  ground.receiveShadow = true
  scene.add(ground)

  await rest()
  // ---- foundation
  const foot: Piece[] = [], bars: Piece[] = [], topBars: Piece[] = []
  ZS.forEach((z, i) => foot.push(box(0, 0.1, z, 12.9, 0.26, 0.8, { t: i * 0.15, grow: true }), box(0, 0.33, z, 12.5, 0.28, 0.36, { t: 0.55 + i * 0.12, grow: true })))
  XS.forEach((x, i) => foot.push(box(x, 0.101, 0, 0.8, 0.26, 9.6, { t: 0.2 + i * 0.1, grow: true }), box(x, 0.331, 0, 0.36, 0.28, 9.2, { t: 0.6 + i * 0.1, grow: true })))
  const cage = (x: number, z: number, y: number, h: number, t: number, to: Piece[]) => {
    for (const i of [-1, 1]) for (const j of [-1, 1]) to.push(box(x + i * 0.11, y + h / 2, z + j * 0.11, 0.022, h * r(0.93, 1.05), 0.022, { t: t + r(0, 0.05), from: [0, 3, 0] }))
    for (let k = 1; k < h / 0.2; k++) to.push(box(x, y + k * 0.2, z, 0.25, 0.014, 0.25, { t: t + 0.1, from: [0, 1.4, 0] }))
  }
  XS.forEach((x, i) => ZS.forEach((z, j) => { cage(x, z, 0.4, 1.7, (i * 3 + j) / 14, bars); cage(x, z, F2, 1, (i * 3 + j) / 14, topBars) }))
  const footings = add(new Part(foot, { ...concrete, color: '#918d85', settle: 0.35 })), starters = add(new Part(bars, steel)), crown = add(new Part(topBars, steel))
  const boards = add(new Part(Array.from({ length: 22 }, (_, i) => box(-6.1 + (i % 11) * 1.22, 0.24, (i < 11 ? 1 : -1) * 4.85, 1.2, 0.44, 0.04, { t: i / 24, from: [0, 1.2, i < 11 ? 2 : -2] })), ply))

  // ---- frame
  const colsAt = (y: number, h: number) => XS.flatMap((x, i) => ZS.map((z, j) => box(x, y + h / 2, z, 0.32, h, 0.32, { t: (i * 3 + (2 - j)) / 14, grow: true })))
  const cols1 = add(new Part(colsAt(0.3, F1 - 0.5), { ...concrete, settle: 0.4 })), cols2 = add(new Part(colsAt(F1, F2 - F1 - 0.2), { ...concrete, settle: 0.4 }))
  const plinth = add(new Part([box(0, F0 / 2, 0, 12.8, F0, 9.6, { grow: true })], { ...concrete, settle: 1 }))
  const sheet = (y: number, w: number, d: number, dz: number, th: number) => Array.from({ length: 12 }, (_, i) => box(-w / 2 + (i + 0.5) * w / 12, y - th / 2, dz, w / 12 + 0.002, th, d, { t: i / 12, grow: true }))
  const slab1 = add(new Part([...sheet(F1, 13.2, 10, 0, 0.26), box(-2.8, F1 - 0.12, 5.8, 7.2, 0.22, 1.7, { t: 0.9, grow: true })], { ...concrete, settle: 0.3 })), slab2 = add(new Part(sheet(F2, 13.8, 11, 0.3, 0.28), { ...concrete, settle: 0.3 }))
  const props = (y: number, h: number) => {
    const o: Piece[] = []
    for (let i = 0; i < 13; i++) for (let j = 0; j < 9; j++) o.push(box(-6.1 + i * 1.02 + r(-0.05, 0.05), y + h / 2, -4.6 + j * 1.15 + r(-0.05, 0.05), 0.075, h, 0.075, { t: r(0, 0.9), from: [0, 0, 6] }))
    for (let i = 0; i < 11; i++) o.push(box(-6 + i * 1.2, y + h + 0.02, 0, 1.19, 0.04, 10.1, { t: 0.4 + i / 20, from: [0, 2, 0] }))
    return add(new Part(o, ply))
  }
  const props1 = props(F0, F1 - F0 - 0.3), props2 = props(F1, F2 - F1 - 0.32)

  await rest()
  // ---- blocks, then plaster over them. Holes are measured along each wall.
  const gFront = [[0.8, 3.2, 0.8, 2.6], [4.8, 7.2, 0, 2.6], [8.8, 11.2, 0.8, 2.6]], uFront = [[0.8, 6.8, 0, 2.6], [8.8, 11.2, 0.8, 2.6]], side = [[1.2, 3.2, 0.8, 2.6], [5.6, 7.6, 0.8, 2.6]]
  const blocks: Piece[] = [], skin: Piece[] = [], LEVELS: [number, number, number[][]][] = [[F0, F1 - 0.26, gFront], [F1, F2 - 0.28, uFront]]
  LEVELS.forEach(([y0, y1, front], l) => {
    const face = (p: [number, number], q: [number, number], holes: number[][], ox: number, oz: number) => {
      blocks.push(...wall(p, q, y0, y1, holes, [0.4, 0.2], 0.2, true, (u, y) => ({ t: l * 0.5 + (y * 0.92 + u * 0.05 + R() * 0.03) * 0.5, from: [ox * r(2, 5), r(1.5, 4), oz * r(2, 5)] as V3, tint: r(0.8, 1.12) })))
      const out = (c: [number, number]): [number, number] => [c[0] + ox * 0.02 + (oz ? Math.sign(c[0]) * 0.17 : 0), c[1] + oz * 0.02 + (ox ? Math.sign(c[1]) * 0.17 : 0)], low = l ? 0 : F0
      // plaster is one sheet between openings, one below and one above each
      const P = out(p), Q = out(q), len = Math.hypot(Q[0] - P[0], Q[1] - P[1]), sheet = (u0: number, u1: number, a: number, b: number) => {
        if (b - a < 0.02) return
        const k = (u0 + u1) / 2 / len, w = u1 - u0
        skin.push(box(mix(P[0], Q[0], k), (a + b) / 2, mix(P[1], Q[1], k), oz ? w : 0.3, b - a, oz ? 0.3 : w))
      }
      let from = 0
      for (const [u0, u1, a, b] of holes) { const l0 = u0 + 0.18, l1 = u1 + 0.16; sheet(from, l0, y0 - low, y1); sheet(l0, l1, y0 - low, y0 + a + (a ? 0.01 : 0)); sheet(l0, l1, y0 + b - 0.03, y1); from = l1 }
      sheet(from, len, y0 - low, y1)
    }
    face([-6, 4.4], [6, 4.4], front, 0, 1); face([-6, -4.4], [6, -4.4], side, 0, -1); face([-6, 4.4], [-6, -4.4], side, -1, 0); face([6, 4.4], [6, -4.4], side, 1, 0)
  })
  const COUNT = blocks.length, order = blocks.map((b) => b.t!).sort((a, b) => a - b)
  const brickwork = add(new Part(blocks, { color: '#a8a49a', tex: 'rough', tile: 0.7, vary: true, joint: '#7d786f', settle: 0.1, bevel: 0.016 }))
  skin.push(box(0, F1 - 0.13, 0, 13.26, 0.3, 10.06), box(-2.8, F1 - 0.12, 5.83, 7.26, 0.27, 1.72), box(0, F2 - 0.14, 0.3, 13.86, 0.32, 11.06))
  for (const s of [-1, 1]) skin.push(box(0, F2 + 0.4, 0.3 + s * 5.42, 13.8, 0.82, 0.16), box(s * 6.82, F2 + 0.4, 0.3, 0.16, 0.82, 10.7))
  skin.push(box(3.4, F2 + 1.25, -2, 3.8, 2.5, 4), box(3.4, F2 + 2.55, -2, 4.3, 0.18, 4.5))
  const plaster = add(new Part(skin, { color: '#ede7db', tex: 'plaster', tile: 2.2, grain: 0.3, bump: 0.55, rough: 0.82, bevel: 0 }))

  // ---- scaffold
  const poles: Piece[] = [], planks: Piece[] = []
  for (let i = 0; i < 7; i++) for (const o of [2.6, 3.6]) poles.push(box(-6.6 + i * 2.2, 3.7, 4.4 + o, 0.06, 7.4, 0.06, { t: i / 8, grow: true }))
  for (let i = 0; i < 5; i++) for (const o of [0.9, 1.9]) poles.push(box(-6.4 - o, 3.7, -4.6 + i * 2.3, 0.06, 7.4, 0.06, { t: i / 8, grow: true }))
  for (const y of [2, 4, 6]) {
    for (const o of [2.6, 3.6]) poles.push(box(0, y, 4.4 + o, 13.8, 0.055, 0.055, { t: 0.5, from: [6, 0, 0] }))
    for (const o of [0.9, 1.9]) poles.push(box(-6.4 - o, y, 0, 0.055, 0.055, 9.8, { t: 0.5, from: [0, 0, -6] }))
    for (let k = 0; k < 4; k++) planks.push(box(0, y + 0.05, 7.12 + k * 0.25, 13.6, 0.04, 0.23, { t: y / 8, from: [8, 0, 3] }), box(-7.42 - k * 0.25, y + 0.05, 0, 0.23, 0.04, 9.6, { t: y / 8, from: [-3, 0, 8] }))
  }
  const scaffold = add(new Part(poles, { color: '#a3a5a4', tex: 'rough', tile: 0.6, bump: 0.3, rough: 0.4, metal: 0.6, settle: 0.3, bevel: 0.02 })), decks = add(new Part(planks, { ...ply, settle: 0.3 }))

  await rest()
  // ---- finish: brick, frames, glass, door, balcony
  const brick = add(new Part(wall([2.2, 4.6], [6.24, 4.6], 0.02, F2 - 0.28, [[0.6, 3, 0.8 + F0, 2.6 + F0], [0.6, 3, 4.03, 5.83]], [0.23, 0.076], 0.16, true, (_, y) => ({ t: y * 0.9 + R() * 0.05, from: [r(-0.4, 0.4), 0.8, 1.6] as V3, tint: r(0.62, 1.2) })), { color: '#a9573c', tex: 'rough', tile: 0.4, vary: true, bump: 0.8, joint: '#c9bba9', bevel: 0.007 }))
  const frames: Piece[] = [], panes: Piece[] = [], timber: Piece[] = [], cloth: Piece[] = [], lit: Piece[] = []
  const win = (u0: number, u1: number, y0: number, y1: number, put: (u: number, y: number, w: number, h: number, d: number, t: number) => Piece) => {
    const w = u1 - u0, h = y1 - y0, c = (u0 + u1) / 2, y = (y0 + y1) / 2, n = Math.max(2, Math.round(w / 1.2)), t = R() * 0.7
    panes.push(put(c, y, w, h, 0.02, t))
    for (let i = 0; i <= n; i++) frames.push(put(u0 + w * i / n, y, 0.06, h, 0.1, t))
    for (const s of [-1, 1]) frames.push(put(c, y + s * h / 2, w + 0.06, 0.07, 0.1, t))
  }
  for (const [L, , holes] of LEVELS) {
    for (const [u0, u1, y0, y1] of holes) {
      const c = -6 + (u0 + u1) / 2, h = y1 - y0, y = L + (y0 + y1) / 2
      if (u0 === 4.8) {
        timber.push(box(c - 0.5, y, 4.42, 1.25, h, 0.08, { t: 0.4, from: [0, 0, 2.5] }))
        panes.push(box(c + 0.68, y, 4.42, 1.02, h, 0.02, { t: 0.5, from: [0, 0, 2.5] }))
        frames.push(box(c + 0.02, y, 4.52, 0.045, 1.2, 0.08, { t: 0.9, from: [0, 0, 1] }), box(c, L + y1, 4.42, 2.44, 0.07, 0.12, { t: 0.5, from: [0, 0, 2] }), box(c + 0.16, y, 4.42, 0.06, h, 0.12, { t: 0.5, from: [0, 0, 2] }))
      } else {
        win(-6 + u0, -6 + u1, L + y0, L + y1, (u, yy, w, hh, d, t) => box(u, yy, 4.42, w, hh, d, { t, from: [0, 0, 2.5] }))
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cloth.push(box(c + s * ((u1 - u0) / 2 - 0.05 - i * 0.085), y, 4.12 + (i % 2) * 0.05, 0.09, h + 0.1, 0.05, { t: 0.5 }))
      }
    }
    for (const [u0, u1, y0, y1] of side) for (const s of [-1, 1]) win(4.4 - u1, 4.4 - u0, L + y0, L + y1, (u, yy, w, hh, d, t) => box(s * 6.02, yy, u, d, hh, w, { t, from: [s * 2.5, 0, 0] }))
    for (const [u0, u1, y0, y1] of side) win(-6 + u0, -6 + u1, L + y0, L + y1, (u, yy, w, hh, d, t) => box(u, yy, -4.42, w, hh, d, { t, from: [0, 0, -2.5] }))
    lit.push(box(0, L + 1.5, -0.2, 11.5, 2.9, 0.1), box(-2, L + 1.5, 2, 0.14, 2.9, 4.4), box(2, L + 1.5, 2, 0.14, 2.9, 4.4))
  }
  const frame = add(new Part(frames, bronze)), door = add(new Part(timber, { color: '#8f532e', tex: 'wood', tile: 1.1, bump: 0.5, rough: 0.42, settle: 0.5 }))
  const glass = add(new Part(panes, { color: '#22323c', tex: 'plaster', tile: 9, grain: 0, bump: 0.08, rough: 0.03, metal: 0.35, settle: 0.3, bevel: 0 }), false), inside = add(new Part(lit, { color: '#e8d8bc', glow: '#ff9d4a', tex: 'plaster', bevel: 0 }), false)
  const curtains = add(new Part(cloth, { color: '#e2c7a2', glow: '#d9742c', tex: 'wood', tile: 0.5, grain: 0.25, bevel: 0.03 })); curtains.material.emissiveIntensity = 0
  glass.material.transparent = true; glass.material.opacity = 0.34
  // stone sills, raised surrounds, drip edges and a cap on the parapet
  const trims: Piece[] = [box(0, F2 + 0.84, 5.72, 14.1, 0.08, 0.3), box(0, F2 + 0.84, -5.12, 14.1, 0.08, 0.3), box(6.82, F2 + 0.84, 0.3, 0.3, 0.08, 10.9), box(-6.82, F2 + 0.84, 0.3, 0.3, 0.08, 10.9), box(0, F2 - 0.36, 0.3, 13.98, 0.06, 11.18), box(0, F1 - 0.3, 0, 13.36, 0.05, 10.16)]
  LEVELS.forEach(([L, , holes], l) => {
    for (const [u0, u1, y0, y1] of holes) {
      const c = -6 + (u0 + u1) / 2, w = u1 - u0, z = u0 === 8.8 ? 4.69 : 4.6
      for (const s of [-1, 1]) trims.push(box(c + s * (w / 2 + 0.05), L + (y0 + y1) / 2, z, 0.12, y1 - y0 + 0.2, 0.12))
      trims.push(box(c, L + y1 + 0.06, z, w + 0.22, 0.14, 0.14)); if (y0) trims.push(box(c, L + y0 - 0.04, z + 0.05, w + 0.36, 0.09, 0.26))
    }
    for (const s of [-1, 1]) for (const [u0, u1, y0, y1] of side) { const c = 4.4 - (u0 + u1) / 2, w = u1 - u0; trims.push(box(s * 6.24, L + y0 - 0.04, c, 0.24, 0.09, w + 0.34), box(s * 6.19, L + y1 + 0.06, c, 0.14, 0.14, w + 0.2)); for (const k of [-1, 1]) trims.push(box(s * 6.19, L + (y0 + y1) / 2, c + k * (w / 2 + 0.05), 0.12, y1 - y0 + 0.2, 0.12)) }
    void l
  })
  const trim = add(new Part(trims.map((q, i) => ({ ...q, t: (i % 17) / 17, from: [0, 0.5, 0] as V3 })), { color: '#f3eee3', tex: 'plaster', tile: 1.3, grain: 0.25, bump: 0.4, rough: 0.7, settle: 0.3, bevel: 0.018 }))
  // timber under the balcony and beside the door
  const slats: Piece[] = []; for (let i = 0; i < 46; i++) slats.push(box(-6.3 + i * 0.156, F1 - 0.255, 5.72, 0.14, 0.03, 1.72, { t: i / 60, from: [0, -0.4, 1] })); for (let i = 0; i < 9; i++) slats.push(box(-2.42 + i * 0.085, F0 + 1.35, 4.62, 0.045, 2.5, 0.07, { t: 0.4 + i / 20, from: [0, 0.6, 0.8] }))
  const batten = add(new Part(slats, { color: '#a5683a', tex: 'wood', tile: 1.2, vary: true, rough: 0.55, settle: 0.3, bevel: 0.01 }))
  await rest()
  const life = rooms(F0, F1)
  await rest()
  const fit = fittings(F2)
  await rest()
  const plot = garden(), mix1 = mixer(MIXER); scene.add(life.group, fit.group, plot.group, mix1.group, street())
  const rails: Piece[] = [box(-2.8, F1 + 1, 6.58, 7.2, 0.05, 0.05, { t: 0.9 })]
  for (let i = 0; i < 60; i++) rails.push(box(-6.35 + i * 0.12, F1 + 0.5, 6.58, 0.02, 1, 0.02, { t: i / 70, grow: true }))
  for (const x of [-6.36, 0.76]) { rails.push(box(x, F1 + 1, 5.8, 0.05, 0.05, 1.6, { t: 0.9 })); for (let i = 0; i < 13; i++) rails.push(box(x, F1 + 0.5, 6.5 - i * 0.12, 0.02, 1, 0.02, { t: 0.6 + i / 40, grow: true })) }
  const rail = add(new Part(rails, bronze))
  const spots = add(new Part([-4.6, -0.6].map((x) => box(x, F1 - 0.28, 5.7, 0.16, 0.02, 0.16)), { color: '#fff', glow: '#ffc27a', tex: 'plaster' }), false)

  // ---- garden, and a charpai to sit on
  const paving: Piece[] = [box(0, 0.3, 5.65, 3.4, 0.15, 1.5, { from: [0, 1, 0] }), box(0, 0.1, 6.1, 3.9, 0.2, 1.4, { t: 0.05, from: [0, 1, 0] })]
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) paving.push(box((i - 1.5) * 0.84, 0.03, 7.2 + j * 0.84, 0.81, 0.07, 0.81, { t: 0.1 + j / 9 + R() * 0.08, from: [0, 1.6, 0], tint: r(0.88, 1.08) }))
  const path = add(new Part(paving, { color: '#bdae99', tex: 'concrete', tile: 1.6, vary: true, settle: 0.2, bevel: 0.015 }))
  const cot: Piece[] = []
  for (const x of [-1, 1]) for (const z of [-0.5, 0.5]) cot.push(box(-8.6 + x, 0.27, 8.4 + z, 0.1, 0.55, 0.1))
  for (const s of [-1, 1]) cot.push(box(-8.6, 0.45, 8.4 + s * 0.5, 2, 0.08, 0.08), box(-8.6 + s, 0.45, 8.4, 0.08, 0.08, 1))
  for (let i = 0; i < 22; i++) cot.push(box(-9.55 + i * 0.09, 0.47, 8.4, 0.045, 0.02, 0.98, { tint: 2.1 }))
  const charpai = add(new Part(cot.map((q, i) => ({ ...q, tint: q.tint ?? 1, t: i / 40, from: [0, 1, 0] as V3 })), { color: '#7d4e2c', tex: 'wood', tile: 0.8, vary: true }))

  // thin things are lit the same from both sides, or half of them would be black
  const UNFLIPPED = 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'

  await rest()
  // leaves: one small card each, swaying. A spot is [x, z, bottom, width, height].
  const twig = sprig()
  const leafy = (n: number, places: number[][], colour: string, size: number, grow: { value: number }, mid: V3, tips?: V3[]) => {
    const m = new THREE.MeshStandardMaterial({ color: colour, map: twig, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75 }), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: twig, alphaTest: 0.42, side: THREE.DoubleSide })
    const patch = (sh: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, { uTime: world.time, uGrow: grow, uMid: { value: new THREE.Vector3(...mid) } })
      sh.vertexShader = 'uniform float uTime, uGrow; uniform vec3 uMid;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n transformedNormal = normalize(normalMatrix * (normalize(instanceMatrix[3].xyz - uMid) + .75 * (instanceMatrix * vec4(objectNormal, 0.)).xyz * sign(instanceMatrix[1].y)));').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 o = instanceMatrix[3].xyz; transformed *= uGrow; transformed.xy += .3 * sin(uTime * 1.6 + o.x * .7 + o.z * .9 + vec2(0., 1.3)) * uGrow;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', UNFLIPPED)
    }
    m.onBeforeCompile = dm.onBeforeCompile = patch; m.customProgramCacheKey = () => 'leaf'; dm.customProgramCacheKey = () => 'leaf-depth'
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.35, 0), m, n * places.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), hue = new THREE.Color(), at = new THREE.Vector3(), sz = new THREE.Vector3(), g = () => (R() + R() + R() - 1.5) * 0.9
    places.forEach(([x, z, base, wide, high], s) => {
      const blobs = Array.from({ length: 20 }, (_, i) => { const a = i * 2.4 + r(-0.5, 0.5), u = R(), w = wide * (1 - 0.75 * Math.abs(u - 0.4)) * r(0.3, 1); return [Math.cos(a) * w, base + high * u, Math.sin(a) * w] })
      for (let i = 0; i < n; i++) {
        const b = tips ? tips[(R() * tips.length) | 0] : blobs[(R() * 20) | 0], loose = tips ? 0.13 : 0.4, y = Math.max(0.03, b[1] + g() * (tips ? 0.5 : high * 0.18))
        mesh.setMatrixAt(s * n + i, M.compose(at.set(x + b[0] + g() * wide * loose, y, z + b[2] + g() * wide * loose), q.setFromEuler(e.set(r(-1.2, 1.2), r(0, 6.3), r(-0.6, 0.6))), sz.setScalar(size * r(0.7, 1.3))))
        mesh.setColorAt(s * n + i, c.setScalar(r(0.55, 1.15) * mix(0.55, 1.15, clamp((y - base) / high))).multiply(hue.setRGB(r(0.85, 1.2), 1, r(0.7, 1))))
      }
    })
    mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false
    scene.add(mesh)
  }
  const trees = [[-15, -11.8, 1], [-20, -15, 1.25], [-11, -14, 0.95], [11.8, -11.8, 1.05], [17, -12, 1.2], [22, -5, 1], [4, -17, 1], [-4, -19, 1.1], [30, -17, 1.35], [-29, -20, 1.3]]
  const wood = trees.map(([x, z, s]) => {
    const show = { value: 1 }, { wood: trunk, tips } = branches(s, r); trunk.position.set(x, 0, z); trunk.rotation.y = 0; scene.add(trunk)
    leafy(small ? 1000 : 6000, [[x, z, 0, 2.7 * s, 6 * s]], '#c4c497', (small ? 0.78 : 0.4) * s, show, [x, 3.4 * s, z], tips)
    return { show, trunk, dir: Math.atan2(x, z) }
  })
  const hedge = { value: 0 }
  leafy(small ? 120 : 330, [...[0, 1, 2, 3, 4, 5].map((i) => [-5.8 + i * 0.72, 5.35, 0.1, 0.42, 0.55]), ...[0, 1, 2, 3, 4].map((i) => [2.7 + i * 0.8, 5.45, 0.1, 0.42, 0.5]), ...Array.from({ length: 9 }, (_, i) => [-6.9, 4 - i, 0.1, 0.42, 0.6])], '#cddba0', 0.24, hedge, [0, -3, 0])

  const blades = small ? 14000 : 90000, blade = new THREE.BufferGeometry(), bm = new THREE.MeshStandardMaterial({ color: '#a3bd62', side: THREE.DoubleSide, roughness: 0.9 })
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.011, 0, 0, 0.011, 0, 0, 0, 1, 0], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3))
  bm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: world.time, uGreen: world.green })
    sh.vertexShader = 'uniform float uTime, uGreen;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 o = instanceMatrix[3].xyz; float up = smoothstep(.05, .22, uGreen * 1.25 - length(o.xz) / 26.); transformed.y *= up; transformed.x += position.y * .6 * sin(uTime * 1.9 + o.x * .5 + o.z * .4) * up;`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', UNFLIPPED)
  }
  const lawn = new THREE.InstancedMesh(blade, bm, blades), LM = new THREE.Matrix4(), lq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), lp = new THREE.Vector3(), ls = new THREE.Vector3(), lc = new THREE.Color()
  for (let i = 0; i < blades;) {
    const x = r(-17, 17), z = r(-3, 12.2)
    if ((Math.abs(x) < 6.6 && z < 5.7) || (Math.abs(x) < 2)) continue
    lawn.setMatrixAt(i, LM.compose(lp.set(x, 0, z), lq.setFromAxisAngle(UP, r(0, 6.3)), ls.set(small ? 2.2 : 1, r(0.05, 0.13), 1)))
    lawn.setColorAt(i++, lc.setScalar(r(0.6, 1.15)))
  }
  lawn.receiveShadow = true; lawn.frustumCulled = false
  scene.add(lawn)

  // the street behind
  const houses: Piece[] = [], far: Piece[] = []
  for (let i = 0; i < 26; i++) {
    const x = -100 + i * 8 + r(-1, 1), z = r(-62, -30), w = r(6, 10), h = r(5, 10), tint = r(0.8, 1.1)
    houses.push(box(x, h / 2, z, w, h, 9, { tint }), box(x + w * 0.2, h + 0.9, z, 2.4, 1.8, 3, { tint }))
    for (let f = 0; f < Math.floor(h / 3.2); f++) for (let k = 0; k < Math.floor(w / 2); k++) far.push(box(x - w / 2 + 1.2 + k * 1.9, 1.8 + 3.1 * f, z + 4.52, 1, 1.3, 0.1))
  }
  add(new Part(houses, { color: '#c9b198', tex: 'plaster', tile: 5, grain: 1.6, bevel: 0 }), false)
  add(new Part(far, { color: '#4e463e', tex: 'plaster', rough: 0.3 }), false)
  const farLit = add(new Part(far.filter(() => R() < 0.4).map((q) => ({ ...q, size: [1.01, 1.31, 0.12] as V3 })), { color: '#8d7966', glow: '#ff9c4c', tex: 'plaster' }), false)

  // sand and block piles
  const heap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.35, 40, 6), new THREE.MeshStandardMaterial({ color: '#c6a475', roughness: 1 })), hp = heap.geometry.attributes.position
  for (let i = 0; i < hp.count; i++) { const k = 1 + 0.12 * Math.sin(hp.getX(i) * 3 + hp.getZ(i) * 2); hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k) }
  heap.geometry.computeVertexNormals(); heap.position.set(-12.5, 0.6, 3); heap.castShadow = heap.receiveShadow = true
  scene.add(heap)
  const pile = add(new Part(Array.from({ length: 120 }, (_, i) => box(8.8 + (i % 6) * 0.42, 0.12 + Math.floor(i / 30) * 0.2, 7 + (Math.floor(i / 6) % 5) * 0.42, 0.4, 0.2, 0.4, { t: i / 130, from: [0, 2.5, 0], tint: r(0.8, 1.1) })), { color: '#a8a49a', tex: 'rough', tile: 0.7, vary: true, bevel: 0.016 }))

    // dust stays where the wheels raised it, so it works in both directions
  const DUST = 70, dustA = new Float32Array(DUST * 4), dg = new THREE.BufferGeometry(); for (let i = 0; i < DUST; i++) dustA.set([-52 + (i / DUST) * 112, r(0, 1), r(-1, 1), r(0.6, 1.3)], i * 4)
  dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3)); dg.setAttribute('a', new THREE.BufferAttribute(dustA, 4))
  const dustU = { uX: { value: -99 }, uC: { value: new THREE.Color('#c9ab88') }, uH: { value: 1 }, uGo: { value: 0 } }, dust = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: dustU,
    vertexShader: `attribute vec4 a; uniform float uX, uH, uGo; varying float o; void main(){ float age = (uX - a.x) / 9.; o = step(0., age) * smoothstep(0., .08, age) * pow(clamp(1. - age, 0., 1.), 1.6) * uGo; vec4 p = viewMatrix * vec4(a.x - age * 1.2, .3 + age * 1.1 * a.w, ${LANE.toFixed(1)} + a.z * (1. + age), 1.); gl_Position = projectionMatrix * p; gl_PointSize = uH * (.7 + age * 2.6) * a.w / -p.z; }`,
    fragmentShader: `uniform vec3 uC; varying float o; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uC, o * .3 * pow(max(0., 1. - d), 1.5)); }` })); dust.frustumCulled = false; scene.add(dust)

  await rest()
  // ---- the bags
  const print = (c: CanvasRenderingContext2D, w: number, h: number) => { c.fillRect(0, h * 0.09, w, h * 0.055); c.fillRect(0, h * 0.86, w, h * 0.055); c.textAlign = 'center'; c.font = `800 ${h * 0.3}px system-ui, sans-serif`; c.fillText('CEMENT', w / 2, h * 0.52); c.font = `700 ${h * 0.12}px system-ui, sans-serif`; c.fillText('PORTLAND  50 kg', w / 2, h * 0.72) }
  const crease = Array.from({ length: 90 }, () => [r(0, 1), r(0, 1), r(-0.16, 0.16), r(-0.09, 0.09), r(0.2, 1)])
  const paper = drawn(1024, 600, (c, w, h) => {
    c.fillStyle = '#c9c0ab'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '90,80,62' : '250,246,232'},.05)`; c.fillRect(R() * w, R() * h, 70 * R(), 3) }
    c.fillStyle = '#2f6b4f'; print(c, w, h); for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, q = 40 + R() * 120, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(176,170,156,.55)'); g.addColorStop(1, 'rgba(176,170,156,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2) }
    for (const [x, y, a, b, k] of crease) { c.strokeStyle = `rgba(70,60,44,${0.2 * k})`; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x * w, y * h); c.quadraticCurveTo((x + a * 0.6) * w, (y + b * 0.2) * h, (x + a) * w, (y + b) * h); c.stroke() }
  })
  const folds = drawn(1024, 600, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); c.filter = 'blur(3px)'; for (const [x, y, a, b, k] of crease) for (const [o, v] of [[-5, 210], [5, 40]]) { c.strokeStyle = `rgba(${v},${v},${v},${k * 0.7})`; c.lineWidth = 9; c.beginPath(); c.moveTo(x * w, y * h + o); c.quadraticCurveTo((x + a * 0.6) * w, (y + b * 0.2) * h + o, (x + a) * w, (y + b) * h + o); c.stroke() } }); folds.colorSpace = THREE.NoColorSpace
  // a full paper bag: fat in the middle, pinched at the ends, never quite flat
  const sack = new RoundedBoxGeometry(0.75, 0.17, 0.45, small ? 3 : 5, 0.07)
  { const p = sack.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.375, z = p.getZ(i) / 0.225, y = p.getY(i), fat = 1 - 0.36 * Math.abs(x) ** 5 - 0.24 * Math.abs(z) ** 4; p.setY(i, y * fat + 0.007 * Math.sin(x * 7 + z * 3)); p.setZ(i, p.getZ(i) * (1 - 0.05 * x * x + 0.03 * Math.cos(x * 9))) } sack.computeVertexNormals() }
  const sackM = new THREE.MeshStandardMaterial({ map: paper, bumpMap: folds, bumpScale: 2.2, roughness: 0.86 })
  const bags = new THREE.InstancedMesh(sack, sackM, BAGS); bags.castShadow = bags.receiveShadow = true; bags.frustumCulled = false; scene.add(bags)
  await rest()
  const truck = createTruck(sack, sackM, small); truck.group.position.z = LANE; scene.add(truck.group)

  await rest()
  // ---- the men: four carry, one stands on the load and hands down, one drives
  const CREW = [{ cloth: '#c9c3b2', wrap: '#b4502c' }, { cloth: '#7f94a6', cap: '#efe9da', beard: '#2a211c', skin: '#7a4c32' }, { cloth: '#8c7a5c', wrap: '#e6dfcf', vest: '#4a3b2e' }, { cloth: '#5f6f62', cap: '#7c2f22', skin: '#9a6845' }]
  const crew = CREW.map((look, i) => { const bag = new THREE.Mesh(sack, sackM); bag.castShadow = true; const p = createPerson({ ...look, seed: i * 1.7 }, bag); scene.add(p.group); return { ...p, x: -12.6 + i * 0.9, z: 12.4 + (i % 2) * 0.5, face: 0, walked: i, speed: 0, step: i % 2, wait: i * 0.8, load: 0, job: '' } })
  const helper = createPerson({ cloth: '#b9a888', wrap: '#2f5f7a', seed: 9 }), driver = createPerson({ cloth: '#e6e0d2', cap: '#3a2f28', beard: '#1a1412', seed: 5 }); truck.body.add(helper.group, driver.group); driver.group.position.set(3.16, 1.62, 0.55); driver.pose({ sit: true, bend: -0.06, reach: 0.9 }); driver.group.traverse((o) => { o.castShadow = false })
  /** Each man walks to his next place, stops there, and picks up or puts down. */
  const work = (job: 'idle' | 'unload' | 'mix', dt: number, time: number) => crew.forEach((m, i) => {
    if (m.job !== job) { m.job = job; if (job === 'idle') m.load = 0; else m.step = m.load ? 1 : 0; m.wait = calm ? 0 : i * 0.7 }
    const goal = job === 'idle' ? [-12.8 + i * 0.95, 12.5 + (i % 2) * 0.45] : job === 'unload' ? (m.step ? [-11.7 + i * 1.05, 11.55] : [STOP + TAIL - 0.7 - (i % 2) * 0.25, LANE - 1.05 + i * 0.62]) : m.step ? [MIXER[0] - 0.95, MIXER[2] - 0.2 + (i % 2) * 0.5] : [-9.6 + (i % 3) * 0.7, 9.15]
    let dx = goal[0] - m.x, dz = goal[1] - m.z, far = Math.hypot(dx, dz)
    if (calm || far > 9) { m.x = goal[0]; m.z = goal[1]; dx = dz = far = 0 }
    // keep a step apart from the man in front
    for (const o of crew) if (o !== m && far > 0.3) { const ox = m.x - o.x, oz = m.z - o.z, d = Math.hypot(ox, oz); if (d < 0.75 && d > 0.01) { dx += (ox / d) * (0.75 - d) * 3 - oz * 0.6; dz += (oz / d) * (0.75 - d) * 3 + ox * 0.6 } }
    const top = m.load ? 1.15 : 1.45, going = far > 0.12 && m.wait <= 0, want = going ? Math.min(top, far * 2.2 + 0.25) : 0; m.speed += (want - m.speed) * Math.min(1, dt * 6)
    const l = Math.hypot(dx, dz) || 1; if (far > 0.05) { m.x += (dx / l) * m.speed * dt; m.z += (dz / l) * m.speed * dt; m.walked += m.speed * dt }
    if (!going && far <= 0.12) { if (m.wait <= 0 && job !== 'idle') { if (m.step === 0) m.load = 1; else m.load = 0; m.step = 1 - m.step; m.wait = 0.9 } }
    m.wait -= dt
    const look = going ? Math.atan2(-dz, dx) : job === 'idle' ? 0.9 - i * 0.35 : m.face, turn = Math.atan2(Math.sin(look - m.face), Math.cos(look - m.face)); m.face += turn * Math.min(1, dt * 7)
    m.group.position.set(m.x, 0, m.z); m.group.rotation.y = m.face
    m.pose({ walked: m.walked, moving: clamp(m.speed / 1.1), load: m.load, bend: m.load ? 0.72 : m.wait > 0 && job !== 'idle' ? 0.55 : 0.04, reach: !m.load && m.wait > 0 && job !== 'idle' ? 0.8 : 0, time: time + i * 3, k: calm ? 1 : Math.min(1, dt * 7) })
  })
  const turned = Array.from({ length: BAGS }, () => r(-0.05, 0.05)), ply2 = { color: '#a67c4c', tex: 'wood', tile: 0.8, vary: true }
  const pallets = STACKS.map(() => { const q: Piece[] = []; for (let i = 0; i < 6; i++) q.push(box(0, 0.115, -0.6 + i * 0.24, 2.36, 0.025, 0.19)); for (const x of [-1.1, 0, 1.1]) { q.push(box(x, 0.055, 0, 0.12, 0.09, 1.4)); q.push(box(x, 0.01, 0, 0.14, 0.02, 1.4)) } return add(new Part(q, ply2)) })
  const inPile = (i: number): V3 => { const k = i % 36; return [-0.76 + (k % 3) * 0.76, 0.215 + Math.floor(k / 9) * 0.15, -0.45 + (Math.floor(k / 3) % 3) * 0.45] }
  const bM = new THREE.Matrix4(), bq = new THREE.Quaternion(), be = new THREE.Euler(), bv = new THREE.Vector3(), bs = new THREE.Vector3()

  const lamps = [[-4, 5.6, 2.4, 26], [-0.5, 5.6, 2.4, 26], [4.2, 2.6, 2.6, 22], [-4, 2.6, 2.6, 22], [0.5, 2.6, 2.4, 13], [-4.6, 3.1, 5.7, 7], [-0.6, 3.1, 5.7, 7]].slice(small ? 2 : 0).map(([x, y, z, power]) => {
    const light = new THREE.PointLight('#ffa45c', 0, 11, 2); light.position.set(x, y, z); scene.add(light)
    return { light, power }
  })

  await rest()
  // ---- drawing
  let composer: EffectComposer | null = null, ao: GTAOPass | null = null, bloom: UnrealBloomPass | null = null, ratio = Math.min(devicePixelRatio, android ? 1.25 : small ? 1.6 : 2)
  if (!small) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }))
    composer.addPass(new RenderPass(scene, camera))
    ao = new GTAOPass(scene, camera, 1, 1); ao.setGBuffer(composer.readBuffer.depthTexture!, undefined); ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.15, samples: 16 }); ao.updatePdMaterial({ radius: 6, samples: 12 }); ao.blendIntensity = 0.9; composer.addPass(ao); composer.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.1, 0.5, 0.95)); composer.addPass(new OutputPass())
  }
  const resize = () => {
    const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1, a = W / H
    camera.aspect = a; camera.fov = a >= 1.6 ? 36 : Math.min(58, 2 * Math.atan(Math.tan(18 * Math.PI / 180) * 1.6 / a) * 180 / Math.PI)
    // leave room for the words: left on wide screens, below on tall ones
    if (a > 1) camera.setViewOffset(W, H, -W * 0.13, 0, W, H); else camera.setViewOffset(W, H, 0, H * 0.17, W, H)
    dustU.uH.value = (H * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer?.setPixelRatio(ratio); composer?.setSize(W, H)
  }
  const eye = [0, 0, 0, 0, 0, 0], state = { t: 0, yaw: 0, pitch: 0, dragYaw: 0, dragPitch: 0, own: 4 }

  // s is how much of the house stands: 1 foundation, 2 frame, 3 blocks, 4 finished
  function build(s: number, t: number, dt: number) {
    const during = (p: Part, a: number, b: number, c = 99, d = 100) => p.set(Math.min(seg(s, a, b), 1 - seg(s, c, d)))
    during(footings, 0.05, 0.7); during(starters, 0.4, 0.95); during(boards, 0.2, 0.55, 1, 1.12)
    during(plinth, 1, 1.15); during(cols1, 1.04, 1.36); during(props1, 1.3, 1.48, 2, 2.2); during(slab1, 1.42, 1.6)
    during(cols2, 1.58, 1.8); during(props2, 1.72, 1.88, 2.1, 2.3); during(slab2, 1.84, 2); during(crown, 1.9, 2, 3.02, 3.14)
    during(pile, 1.9, 2.05, 2.7, 3); during(brickwork, 2.08, 2.95); during(scaffold, 2.42, 2.6, 3.42, 3.6); during(decks, 2.5, 2.66, 3.38, 3.52)
    const up = seg(s, 3.02, 3.4)
    plaster.set(up > 0 ? 1 : 0); plaster.clip.value = up === 1 ? 999 : mix(-0.6, 10.4, up)
    during(brick, 3.3, 3.62); during(frame, 3.42, 3.66); during(glass, 3.42, 3.66); during(door, 3.55, 3.7); during(rail, 3.5, 3.7); during(path, 3.6, 3.85); during(charpai, 3.85, 3.97); during(trim, 3.3, 3.55); during(batten, 3.5, 3.72)
    life.group.visible = s > 3.6; for (const [g, a] of [[fit.group, 3.7], [plot.group, 3.6]] as const) { const k = ease(seg(s, a, a + 0.14)); g.visible = k > 0; g.scale.y = Math.max(0.001, k) }
    inside.set(s > 3.4 ? 1 : 0); curtains.set(s > 3.66 ? 1 : 0); spots.set(s > 3.6 ? 1 : 0)
    world.green.value = ease(seg(s, 3.55, 4)); lawn.visible = world.green.value > 0; hedge.value = ease(seg(s, 3.7, 4)); world.roof.value = seg(s, 1.45, 1.6) * 0.6 + seg(s, 2.2, 2.9) * 0.4
    const sand = 1 - ease(seg(s, 2.6, 3.6)); heap.visible = sand > 0; heap.scale.setScalar(Math.max(sand, 0.001))

    // the truck comes, the men carry this customer's bags to the pallets, and it goes on with the rest
    const rewind = t < 1, x = mix(mix(-64, STOP, 1 - (1 - seg(t, 0.76, 1.12)) ** 2.4), 78, seg(t, 1.8, 2.5) ** 2), un = seg(t, 1.3, 1.76), time = world.time.value, out = un * (BAGS + 7)
    truck.group.visible = t > 0.74 && t < 2.6; const v = truck.drive(x, dt, calm)
    dust.visible = truck.group.visible; dustU.uX.value = x - 2; dustU.uGo.value += (Math.min(1, Math.abs(v) / 5) - dustU.uGo.value) * Math.min(1, dt * 3)
    if (truck.group.visible) {
      const busy = un > 0 && un < 1, top = BED + LAYERS * 0.15 + 0.01, nod = 0.5 - 0.5 * Math.cos(time * 2.6)
      helper.group.position.set(TAIL + (busy ? 1.78 : 3.4), top, busy ? 0.1 : 0.3); helper.group.rotation.y = busy ? Math.PI : 0; helper.pose({ sit: !busy, bend: busy ? 0.35 + 0.75 * nod : 0.12, reach: busy ? 1 : 0, time, k: Math.min(1, dt * 8) })
    }
    const used = seg(s, 0.05, 3.4) * (BAGS + 3), site = s < 3.5 && t > 0.74, here = site && s < 3.45
    pallets.forEach((p, i) => { p.mesh.position.set(STACKS[i][0], 0, STACKS[i][1]); p.set(site && used < (i ? BAGS + 2 : BAGS / 2 + 4) ? 1 : 0) })
    const size = Math.max(0.001, ease(seg(t, 0.8, 0.9)) * (1 - ease(seg(s, 3.3, 3.45))))
    mix1.group.visible = !rewind ? here : site; mix1.group.scale.setScalar(size); mix1.drum.rotation.y = time * 1.6
    for (const m of crew) { m.group.visible = here; m.group.scale.setScalar(size) } if (here) work(un > 0 && un < 1 && t < 1.77 ? 'unload' : t >= 1.76 && used > 0 && used < BAGS ? 'mix' : 'idle', dt, time)
    for (let i = 0; i < BAGS; i++) {
      // on the truck, then slid to the edge and down to a man's back, then on the pallet until it is mixed
      const p = inPile(i), S = STACKS[i < 36 ? 0 : 1], L = slot(i), off = clamp((out - i) / 1.6), laid = clamp((out - i - 5) / 1.2), gone = used > (i < 36 ? 36 - i : 108 - i), z = LANE + L.at[2]
      if (laid > 0) bM.compose(bv.set(S[0] + p[0], p[1] + 0.5 * (1 - ease(laid)), S[1] + p[2]), bq.setFromEuler(be.set(0, turned[i], 0.25 * (1 - laid))), bs.setScalar(site && !gone ? 1 : 0.0001))
      else bM.compose(bv.set(mix(x + L.at[0], x + TAIL - 0.5, ease(seg(off, 0, 0.6))), mix(Math.max(L.at[1], BED + 1.05 * seg(off, 0, 0.3)), 1.45, ease(seg(off, 0.6, 1))), mix(z, LANE + 0.1, off)), bq.setFromEuler(be.set(0, L.turn, 0)), bs.setScalar(truck.group.visible && off < 1 ? 1 : 0.0001))
      bags.setMatrixAt(i, bM)
    }
    bags.instanceMatrix.needsUpdate = true
  }

  let slow = 0, drawnFrames = 0, last = 0
  return {
    count: COUNT,
    resize,
    /** Compile every shader before the first frame, the hidden truck and men too, without holding up the page where the browser allows it. */
    warm() {
      sky.set(DAY[0][1], DAY[1][1], 0)
      const hid: THREE.Object3D[] = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true } })
      const done = renderer.compileAsync(scene, camera); for (const o of hid) o.visible = false
      return done.then(() => undefined)
    },
    /** drag, in screen pixels */
    turn(dx: number, dy: number) { state.dragYaw -= dx * 0.0052; state.dragPitch = clamp(state.dragPitch + dy * 0.003, -0.2, 0.7) },
    point(x: number, y: number) { state.yaw = x * -0.05; state.pitch = y * 0.025 },
    /** goal is the place in the story, own is how much of the house stands once the visitor takes over */
    draw(goalT: number, own: number, now: number, holding: boolean): Frame {
      const dt = Math.min(0.1, now - last || 0.016), near = calm ? 1 : 1 - Math.exp(-dt * 7)
      last = now
      state.t += (goalT - state.t) * near; state.own += (own - state.own) * near * (calm ? 1 : 0.7)
      const t = state.t, free = ease(seg(t, 7, 7.25))
      const s = t < 1 ? 4 * (1 - ease(seg(t, 0.06, 0.82))) : t >= 7 ? mix(4, state.own, free) : t < 2 ? 0 : clamp(Math.floor(t) - 2 + ease(clamp((t % 1) * 1.25)), 0, 4)
      if (free < 0.5 && !holding) { const back = Math.exp(-dt * 2.4); state.dragYaw *= back; state.dragPitch *= back }
      if (!calm) world.time.value = now
      build(s, t, dt)
      let i = 0
      while (i < DAY.length - 2 && t > DAY[i + 1][0]) i++
      if (t >= 7) sky.set('dusk', 'noon', free * seg(s, 3.95, 3.5)); else sky.set(DAY[i][1], DAY[i + 1][1], ease(seg(t, DAY[i][0], DAY[i + 1][0])))
      const dusk = seg(sky.night.value, 0.1, 0.7), on = dusk * seg(s, 3.65, 3.95)
      for (const { light, power } of lamps) light.intensity = power * on
      inside.material.emissiveIntensity = 0.62 * on; curtains.material.emissiveIntensity = 0.4 * on; spots.material.emissiveIntensity = 5 * on; farLit.material.emissiveIntensity = 0.8 * dusk; life.glow.emissiveIntensity = 2.6 * on; fit.glow.emissiveIntensity = plot.glow.emissiveIntensity = 3.2 * on

      along(t, eye)
      const far = camera.aspect < 1 ? 1.38 : 1, dx = (eye[0] - eye[3]) * far, dy = (eye[1] - eye[4]) * far, dz = (eye[2] - eye[5]) * far, rad = Math.hypot(dx, dy, dz)
      const yaw = Math.atan2(dx, dz) + (calm ? 0 : state.yaw) + (free > 0.5 ? state.dragYaw : clamp(state.dragYaw, -0.7, 0.7)), pitch = clamp(Math.asin(dy / rad) + (calm ? 0 : state.pitch) + state.dragPitch, -0.15, 1.2)
      camera.position.set(eye[3] + rad * Math.sin(yaw) * Math.cos(pitch), Math.max(0.6, eye[4] + rad * Math.sin(pitch)), eye[5] + rad * Math.cos(yaw) * Math.cos(pitch))
      camera.lookAt(eye[3], eye[4], eye[5])
      // walking round the house, trees and garden walls step out of the way
      const { x: cx, z: cz } = camera.position; [-cx - 14, cx - 14, -cz - 6].forEach((out, i) => { const h = 1 - free * seg(out, 0, 3); plot.sides[i].visible = h > 0.02; plot.sides[i].scale.y = Math.max(h, 0.02) })
      for (const w of wood) { const gone = free * seg(Math.cos(w.dir - yaw), 0.6, 0.85); w.show.value = 1 - gone; w.trunk.visible = gone < 0.98; w.trunk.scale.setScalar(Math.max(0.01, 1 - gone)) }
      if (bloom) bloom.strength = 0.06 + 0.3 * dusk
      if (composer) { composer.readBuffer = composer.renderTarget2; composer.writeBuffer = composer.renderTarget1; composer.render(dt) } else renderer.render(scene, camera)

      // a slow device gets fewer pixels, not a slower story
      drawnFrames++; slow = dt > 0.045 ? slow + 1 : Math.max(0, slow - 1)
      if (drawnFrames > 30 && slow > 24 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.8); slow = 0; resize() }
      const laid = seg(s, 2.08, 2.95) * 1.1 - 0.05
      let n = 0
      if (laid >= 1) n = COUNT; else while (laid > 0 && n < COUNT && order[n] < laid) n++
      return { t, blocks: n, ready: drawnFrames > 2, night: sky.night.value }
    },
    dispose() {
      sky.dispose()
      scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of ([] as THREE.Material[]).concat(m.material ?? [])) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose() } })
      composer?.dispose(); renderer.dispose()
    },
  }
}
