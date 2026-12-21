// A two-storey Lahore house, its plot, the truck and one day. Metres, y up, the street is at +z. Same plan as the Blender model.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { Part, Piece, NOISE, drawn, rng, wall, world } from './kit'
import { createSky, Mood } from './sky'

type V3 = [number, number, number]
const XS = [-6, -2, 2, 6], ZS = [-4.4, 0, 4.4], F0 = 0.45, F1 = 3.65, F2 = 6.85
const BAGS = 66, STACK = [-10.1, 10.2], STOP = -8.6, LANE = 15.6
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (x: number, a: number, b: number) => clamp((x - a) / (b - a))
const ease = (k: number) => k * k * (3 - 2 * k)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

// Where the camera is as the story moves: [time, x, y, z, look x, look y, look z]
const PATH = [
  [0, -13.5, 1.9, 21, -1.6, 3.5, 0], [0.9, -17.5, 5, 22, -5, 0.8, 4], [1.45, -14.5, 2, 28.5, -8.8, 1.9, 14], [1.9, -13, 3.4, 20, -6, 0.6, 6],
  [2.35, -10.5, 6.5, 13, -1, 0, 1], [2.95, -7, 3.2, 12.5, 1, 0.8, 0], [3.45, 8, 1.7, 15, 0, 3.6, 0], [3.95, 16, 8.5, 15, 0, 3.8, 0],
  [4.4, 12.5, 2.2, 12, 2.5, 3.4, 2], [4.95, 1, 10, 20, 0, 3.4, 0], [5.45, -14, 5.2, 14.5, -2, 3.6, 1], [5.95, -12.5, 2, 20.5, -1.2, 3.4, 0],
  [6.5, -5.5, 1.75, 17.5, -0.4, 3.2, 0], [6.95, -2, 1.7, 14.5, 0, 2.7, 0], [7.3, -13.5, 4.6, 20, 0, 3.3, 0], [9, -13.5, 4.6, 20, 0, 3.3, 0],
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
export type House = ReturnType<typeof createHouse>

export function createHouse(canvas: HTMLCanvasElement, { small, calm }: { small: boolean; calm: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: small, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.3, 5000), sky = createSky(renderer, scene, small ? 1536 : 4096)
  const R = rng(4), r = (a: number, b: number) => a + (b - a) * R()
  const add = (p: Part, cast = true) => { p.mesh.castShadow = cast; scene.add(p.mesh); return p }
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, more: Partial<Piece> = {}): Piece => ({ at: [x, y, z], size: [sx, sy, sz], ...more })
  const concrete = { color: '#a7a298', grain: 0.22, scale: 1.4 }
  const steel = { color: '#6d4434', grain: 0.3, scale: 6, rough: 0.6, metal: 0.4, settle: 0.2 }
  const ply = { color: '#b98a55', grain: 0.3, scale: 2.5, joint: '#5d4326' }
  const bronze = { color: '#2b2520', rough: 0.45, metal: 0.4, settle: 0.3 }

  // ---- ground: bare earth that turns to lawn, and the street
  const gm = new THREE.MeshStandardMaterial({ roughness: 0.97 })
  gm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGreen: world.green, uRoof: world.roof })
    sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = position;')
    sh.fragmentShader = 'uniform float uGreen, uRoof; varying vec3 vWp;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float a = fbm(vWp * .22), b = fbm(vWp * 1.9), c = fbm(vWp * 9.), far = smoothstep(120., 20., length(vWp.xz));
      vec3 soil = mix(vec3(.36, .235, .15), vec3(.56, .41, .28), a * .6 + b * .5) * (.72 + .5 * c);
      soil *= 1. - .25 * far * smoothstep(.62, .7, n3(vWp * 14.));
      float rut = smoothstep(.35, .1, abs(abs(vWp.z - ${LANE}) - 1.)); soil *= 1. - .22 * rut;
      float lawn = step(vWp.z, 12.2) * step(abs(vWp.x), 17.) * step(-9., vWp.z);
      float grown = lawn * smoothstep(.0, .12, uGreen * 1.2 - length(vWp.xz) / 26. + .1 * b - .05);
      vec3 turf = mix(vec3(.10, .15, .035), vec3(.19, .25, .07), b) * (.7 + .6 * c);
      float road = smoothstep(12.7, 12.9, vWp.z + .25 * b) * smoothstep(19.6, 19.3, vWp.z - .25 * b);
      soil = mix(soil, vec3(.30, .27, .24) * (.8 + .4 * c) * (1. - .2 * rut), road * .75);
      diffuseColor.rgb = mix(soil, turf, grown);
      float base = smoothstep(1.6, 0., max(abs(vWp.x) - 6.4, abs(vWp.z) - 4.8)); diffuseColor.rgb *= 1. - .35 * base * uRoof;`)
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), gm)
  ground.receiveShadow = true
  scene.add(ground)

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
  const brickwork = add(new Part(blocks, { color: '#a5a197', grain: 0.2, scale: 7, joint: '#6f6b63', settle: 0.1 }))
  skin.push(box(0, F1 - 0.13, 0, 13.26, 0.3, 10.06), box(-2.8, F1 - 0.12, 5.83, 7.26, 0.27, 1.72), box(0, F2 - 0.14, 0.3, 13.86, 0.32, 11.06))
  for (const s of [-1, 1]) skin.push(box(0, F2 + 0.4, 0.3 + s * 5.42, 13.8, 0.82, 0.16), box(s * 6.82, F2 + 0.4, 0.3, 0.16, 0.82, 10.7))
  skin.push(box(3.4, F2 + 1.25, -2, 3.8, 2.5, 4), box(3.4, F2 + 2.55, -2, 4.3, 0.18, 4.5))
  const plaster = add(new Part(skin, { color: '#ece6d9', grain: 0.07, scale: 1.1, rough: 0.8 }))

  // ---- scaffold
  const poles: Piece[] = [], planks: Piece[] = []
  for (let i = 0; i < 7; i++) for (const o of [2.6, 3.6]) poles.push(box(-6.6 + i * 2.2, 3.7, 4.4 + o, 0.06, 7.4, 0.06, { t: i / 8, grow: true }))
  for (let i = 0; i < 5; i++) for (const o of [0.9, 1.9]) poles.push(box(-6.4 - o, 3.7, -4.6 + i * 2.3, 0.06, 7.4, 0.06, { t: i / 8, grow: true }))
  for (const y of [2, 4, 6]) {
    for (const o of [2.6, 3.6]) poles.push(box(0, y, 4.4 + o, 13.8, 0.055, 0.055, { t: 0.5, from: [6, 0, 0] }))
    for (const o of [0.9, 1.9]) poles.push(box(-6.4 - o, y, 0, 0.055, 0.055, 9.8, { t: 0.5, from: [0, 0, -6] }))
    for (let k = 0; k < 4; k++) planks.push(box(0, y + 0.05, 7.12 + k * 0.25, 13.6, 0.04, 0.23, { t: y / 8, from: [8, 0, 3] }), box(-7.42 - k * 0.25, y + 0.05, 0, 0.23, 0.04, 9.6, { t: y / 8, from: [-3, 0, 8] }))
  }
  const scaffold = add(new Part(poles, { color: '#a3a5a4', rough: 0.4, metal: 0.5, settle: 0.3 })), decks = add(new Part(planks, { ...ply, joint: undefined, settle: 0.3 }))

  // ---- finish: brick, frames, glass, door, balcony
  const brick = add(new Part(wall([2.2, 4.6], [6.24, 4.6], 0.02, F2 - 0.28, [[0.6, 3, 0.8 + F0, 2.6 + F0], [0.6, 3, 4.03, 5.83]], [0.23, 0.076], 0.16, true, (_, y) => ({ t: y * 0.9 + R() * 0.05, from: [r(-0.4, 0.4), 0.8, 1.6] as V3, tint: r(0.62, 1.2) })), { color: '#ad5a3e', grain: 0.25, scale: 9, joint: '#cdbfae' }))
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
    lit.push(box(0, L + 1.5, 0.5, 11.5, 2.9, 0.1))
  }
  const frame = add(new Part(frames, bronze)), door = add(new Part(timber, { color: '#8a4d2a', grain: 0.45, scale: 3, rough: 0.45, settle: 0.5 }))
  const glass = add(new Part(panes, { color: '#1c2a33', rough: 0.06, metal: 0.1, settle: 0.3 }), false), inside = add(new Part(lit, { color: '#e8d8bc', glow: '#ff9d4a', grain: 0.1 }), false)
  const curtains = add(new Part(cloth, { color: '#d8b48a', glow: '#d9742c', grain: 0.12 })); curtains.material.emissiveIntensity = 0
  glass.material.transparent = true; glass.material.opacity = 0.42
  const rails: Piece[] = [box(-2.8, F1 + 1, 6.58, 7.2, 0.05, 0.05, { t: 0.9 })]
  for (let i = 0; i < 60; i++) rails.push(box(-6.35 + i * 0.12, F1 + 0.5, 6.58, 0.02, 1, 0.02, { t: i / 70, grow: true }))
  for (const x of [-6.36, 0.76]) { rails.push(box(x, F1 + 1, 5.8, 0.05, 0.05, 1.6, { t: 0.9 })); for (let i = 0; i < 13; i++) rails.push(box(x, F1 + 0.5, 6.5 - i * 0.12, 0.02, 1, 0.02, { t: 0.6 + i / 40, grow: true })) }
  const rail = add(new Part(rails, bronze))
  const spots = add(new Part([-4.6, -0.6].map((x) => box(x, F1 - 0.27, 5.7, 0.16, 0.02, 0.16)), { color: '#fff', glow: '#ffc27a' }), false)

  // ---- garden, and a charpai to sit on
  const paving: Piece[] = [box(0, 0.3, 5.65, 3.4, 0.15, 1.5, { from: [0, 1, 0] }), box(0, 0.1, 6.1, 3.9, 0.2, 1.4, { t: 0.05, from: [0, 1, 0] })]
  for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) paving.push(box((i - 1.5) * 0.84, 0.03, 7.2 + j * 0.84, 0.81, 0.07, 0.81, { t: 0.1 + j / 9 + R() * 0.08, from: [0, 1.6, 0], tint: r(0.88, 1.08) }))
  const path = add(new Part(paving, { color: '#b9aa95', grain: 0.18, scale: 4, settle: 0.2 }))
  const cot: Piece[] = []
  for (const x of [-1, 1]) for (const z of [-0.5, 0.5]) cot.push(box(-8.6 + x, 0.27, 8.4 + z, 0.1, 0.55, 0.1))
  for (const s of [-1, 1]) cot.push(box(-8.6, 0.45, 8.4 + s * 0.5, 2, 0.08, 0.08), box(-8.6 + s, 0.45, 8.4, 0.08, 0.08, 1))
  for (let i = 0; i < 22; i++) cot.push(box(-9.55 + i * 0.09, 0.47, 8.4, 0.045, 0.02, 0.98, { tint: 2.1 }))
  const charpai = add(new Part(cot.map((q, i) => ({ ...q, tint: q.tint ?? 1, t: i / 40, from: [0, 1, 0] as V3 })), { color: '#7d4e2c', grain: 0.3, scale: 5 }))

  // thin things are lit the same from both sides, or half of them would be black
  const UNFLIPPED = 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'

  // leaves: one small card each, swaying. A spot is [x, z, bottom, width, height].
  const leafy = (n: number, places: number[][], colour: string, size: number, grow: { value: number }, mid: V3) => {
    const m = new THREE.MeshStandardMaterial({ color: colour, side: THREE.DoubleSide, roughness: 0.8 }), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
    const patch = (sh: THREE.WebGLProgramParametersWithUniforms) => {
      Object.assign(sh.uniforms, { uTime: world.time, uGrow: grow, uMid: { value: new THREE.Vector3(...mid) } })
      sh.vertexShader = 'uniform float uTime, uGrow; uniform vec3 uMid;\n' + sh.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n transformedNormal = normalize(normalMatrix * (normalize(instanceMatrix[3].xyz - uMid) + .3 * (instanceMatrix * vec4(objectNormal, 0.)).xyz * sign(instanceMatrix[1].y)));').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec3 o = instanceMatrix[3].xyz; transformed *= uGrow; transformed.xy += .3 * sin(uTime * 1.6 + o.x * .7 + o.z * .9 + vec2(0., 1.3)) * uGrow;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', UNFLIPPED)
    }
    m.onBeforeCompile = dm.onBeforeCompile = patch; m.customProgramCacheKey = () => 'leaf'; dm.customProgramCacheKey = () => 'leaf-depth'
    const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.6, 4).scale(1, 0.55, 1), m, n * places.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), at = new THREE.Vector3(), sz = new THREE.Vector3(), g = () => (R() + R() + R() - 1.5) * 0.9
    places.forEach(([x, z, base, wide, high], s) => {
      const blobs = Array.from({ length: 20 }, (_, i) => { const a = i * 2.4 + r(-0.5, 0.5), u = R(), w = wide * (1 - 0.75 * Math.abs(u - 0.4)) * r(0.3, 1); return [Math.cos(a) * w, base + high * u, Math.sin(a) * w] })
      for (let i = 0; i < n; i++) {
        const b = blobs[(R() * 20) | 0], y = Math.max(0.03, b[1] + g() * high * 0.18)
        mesh.setMatrixAt(s * n + i, M.compose(at.set(x + b[0] + g() * wide * 0.4, y, z + b[2] + g() * wide * 0.4), q.setFromEuler(e.set(r(-1.2, 1.2), r(0, 6.3), r(-0.6, 0.6))), sz.setScalar(size * r(0.7, 1.3))))
        mesh.setColorAt(s * n + i, c.setScalar(r(0.55, 1.1) * mix(0.6, 1.15, clamp((y - base) / high))))
      }
    })
    mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false
    scene.add(mesh)
  }
  const trees = [[-15, -9, 1], [-20, -15, 1.25], [-11, -14, 0.95], [11.8, -8.5, 1.05], [17, -12, 1.2], [22, -5, 1], [4, -17, 1], [-4, -19, 1.1], [30, -17, 1.35], [-29, -20, 1.3]]
  const wood = trees.map(([x, z, s]) => {
    const show = { value: 1 }, trunk = add(new Part([box(x, 2 * s, z, 0.32 * s, 4.4 * s, 0.32 * s, { grow: true })], { color: '#4d3d2f', grain: 0.4, scale: 4 }))
    leafy(small ? 1300 : 5600, [[x, z, 2.7 * s, 2.7 * s, 5 * s]], '#6f8a40', small ? 0.38 : 0.27, show, [x, 4.4 * s, z])
    return { show, trunk, dir: Math.atan2(x, z) }
  })
  const hedge = { value: 0 }
  leafy(small ? 170 : 520, [...[0, 1, 2, 3, 4, 5].map((i) => [-5.8 + i * 0.72, 5.35, 0.1, 0.42, 0.55]), ...[0, 1, 2, 3, 4].map((i) => [2.7 + i * 0.8, 5.45, 0.1, 0.42, 0.5]), ...Array.from({ length: 9 }, (_, i) => [-6.9, 4 - i, 0.1, 0.42, 0.6])], '#76963f', 0.1, hedge, [0, -3, 0])

  const blades = small ? 14000 : 90000, blade = new THREE.BufferGeometry(), bm = new THREE.MeshStandardMaterial({ color: '#7d9a45', side: THREE.DoubleSide, roughness: 0.9 })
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
  add(new Part(houses, { color: '#c4a88c', grain: 0.2, scale: 0.5 }), false)
  add(new Part(far, { color: '#6d5d4e' }), false)
  const farLit = add(new Part(far.filter(() => R() < 0.4).map((q) => ({ ...q, size: [1.01, 1.31, 0.12] as V3 })), { color: '#8d7966', glow: '#ff9c4c' }), false)

  // sand and block piles
  const heap = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.35, 40, 6), new THREE.MeshStandardMaterial({ color: '#c6a475', roughness: 1 })), hp = heap.geometry.attributes.position
  for (let i = 0; i < hp.count; i++) { const k = 1 + 0.12 * Math.sin(hp.getX(i) * 3 + hp.getZ(i) * 2); hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k) }
  heap.geometry.computeVertexNormals(); heap.position.set(-12.5, 0.6, 3); heap.castShadow = heap.receiveShadow = true
  scene.add(heap)
  const pile = add(new Part(Array.from({ length: 120 }, (_, i) => box(8.8 + (i % 6) * 0.42, 0.12 + Math.floor(i / 30) * 0.2, 7 + (Math.floor(i / 6) % 5) * 0.42, 0.4, 0.2, 0.4, { t: i / 130, from: [0, 2.5, 0], tint: r(0.8, 1.1) })), { color: '#a5a197', grain: 0.2, scale: 7, joint: '#77736a' }))

  // ---- the truck, painted the way Pakistani trucks are
  const RED = '#b3261e', YEL = '#f2b01e', GRN = '#0f6b4f', BLU = '#1d4f91'
  const art = drawn(1024, 320, (c, w, h) => {
    c.fillStyle = RED; c.fillRect(0, 0, w, h); c.lineWidth = 10; c.strokeStyle = YEL; c.strokeRect(12, 12, w - 24, h - 24)
    for (let i = 0; i < 26; i++) for (const y of [34, h - 34]) { const x = 34 + i * 38; c.fillStyle = [YEL, GRN, '#fff', BLU][i % 4]; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 18, y); c.lineTo(x, y + 14); c.lineTo(x - 18, y); c.fill() }
    for (const x of [150, w - 150]) {
      for (let ring = 3; ring > 0; ring--) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + ring * 0.26; c.fillStyle = [YEL, '#fff', GRN, BLU][(ring + i) % 4]; c.beginPath(); c.ellipse(x + Math.cos(a) * ring * 24, h / 2 + Math.sin(a) * ring * 24, 19, 9, a, 0, 7); c.fill() }
      c.fillStyle = YEL; c.beginPath(); c.arc(x, h / 2, 16, 0, 7); c.fill()
    }
    c.fillStyle = GRN; c.beginPath(); c.roundRect(278, 74, w - 556, h - 148, 44); c.fill(); c.strokeStyle = YEL; c.lineWidth = 7; c.stroke()
    c.fillStyle = '#fff'; c.font = '800 112px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H&M', w / 2, h / 2 + 6)
  })
  const truck = new THREE.Group(), solid = (color: string, rough = 0.5, metal = 0.1) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; truck.add(m); return m }
  const red = solid(RED, 0.4), yellow = solid(YEL, 0.4), dark = solid('#1d1b1a', 0.8), screen = solid('#16222b', 0.08, 0.3), chrome = solid('#c8c8c8', 0.3, 0.8), panel = new THREE.MeshStandardMaterial({ map: art, roughness: 0.45 }), bed = new THREE.BoxGeometry(4.9, 1.15, 0.09)
  for (const z of [-1.16, 1.16]) put(bed, [red, red, yellow, yellow, panel, panel], -0.9, 1.75, z)
  put(new THREE.BoxGeometry(4.9, 0.14, 2.3), solid('#6b4a2f', 0.9), -0.9, 1.15, 0); put(new THREE.BoxGeometry(0.09, 1.7, 2.4), red, 1.55, 2, 0); put(new THREE.BoxGeometry(7, 0.22, 0.9), dark, 0, 0.86, 0)
  put(new RoundedBoxGeometry(1.75, 1.75, 2.25, 4, 0.16), solid(GRN, 0.35), 2.6, 1.85, 0); put(new RoundedBoxGeometry(0.7, 0.85, 2, 4, 0.12), red, 3.6, 1.3, 0); put(new THREE.BoxGeometry(0.05, 0.72, 1.9), screen, 3.49, 2.2, 0); put(new THREE.BoxGeometry(0.95, 0.62, 2.28), screen, 2.75, 2.24, 0)
  const crest = new THREE.Shape(); crest.moveTo(-1.2, 0); crest.lineTo(-1.35, 0.75); crest.quadraticCurveTo(-0.6, 0.55, 0, 1.15); crest.quadraticCurveTo(0.6, 0.55, 1.35, 0.75); crest.lineTo(1.2, 0)
  put(new THREE.ExtrudeGeometry(crest, { depth: 0.09, bevelEnabled: false }), [yellow, red], 3.1, 2.7, 0).rotation.y = Math.PI / 2
  for (let i = 0; i < 24; i++) put(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 5), chrome, -3.2 + i * 0.2, 1, 1.18)
  const wheels: THREE.Mesh[] = [], tyre = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 28).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 6).rotateX(Math.PI / 2)
  for (const x of [-2.4, -1.25, 2.75]) for (const z of [-0.98, 0.98]) wheels.push(put(tyre, dark, x, 0.5, z), put(hub, yellow, x, 0.5, z))
  for (const z of [-0.75, 0.75]) put(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd89a', emissiveIntensity: 2.2 }), 3.97, 1.35, z)
  scene.add(truck)

  // ---- the bags
  const paper = drawn(512, 300, (c, w, h) => {
    c.fillStyle = '#cfa877'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '90,60,30' : '255,235,200'},.05)`; c.fillRect(R() * w, R() * h, 40 * R(), 3) }
    c.fillStyle = '#8c3323'; c.fillRect(0, 34, w, 26); c.fillRect(0, h - 60, w, 26); c.textAlign = 'center'; c.font = '800 88px system-ui, sans-serif'; c.fillText('CEMENT', w / 2, 170); c.font = '700 44px system-ui, sans-serif'; c.fillText('50 kg', w / 2, 222)
  })
  const bags = new THREE.InstancedMesh(new RoundedBoxGeometry(0.74, 0.15, 0.44, 3, 0.06), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.85 }), BAGS)
  bags.castShadow = bags.receiveShadow = true; bags.frustumCulled = false
  scene.add(bags)
  const turned = Array.from({ length: BAGS }, () => r(-0.05, 0.05)), pallet = add(new Part([box(STACK[0], 0.06, STACK[1], 2.4, 0.12, 1.4)], { color: '#a67c4c', grain: 0.3, scale: 5 }))
  const home = (i: number) => [STACK[0] - 0.76 + (i % 3) * 0.76, 0.2 + Math.floor(i / 9) * 0.145, STACK[1] - 0.45 + (Math.floor(i / 3) % 3) * 0.45]
  const onBed = (i: number) => [-2.7 + (i % 6) * 0.76, 1.3 + Math.floor(i / 24) * 0.145, -0.7 + (Math.floor(i / 6) % 4) * 0.46]
  // where each bag ends up: footings, then columns and slabs, then walls, then plaster
  const goal = (i: number, s: number) => s < 1 ? [XS[i % 4], 0.4, ZS[(i * 2) % 3]] : s < 2 ? [XS[i % 4], i % 2 ? F1 : F2, ZS[(i * 2) % 3]] : s < 3 ? [mix(-5.5, 5.5, (i * 0.37) % 1), i % 2 ? 2 : 5, 4.4] : [mix(-5.5, 5.5, (i * 0.61) % 1), i % 2 ? 3 : 6, 4.6]
  const bM = new THREE.Matrix4(), bq = new THREE.Quaternion(), be = new THREE.Euler(), bv = new THREE.Vector3(), bs = new THREE.Vector3()

  const lamps = [[-4, 5.6, 2.4, 26], [-0.5, 5.6, 2.4, 26], [4.2, 2.6, 2.6, 22], [-4, 2.6, 2.6, 22], [-4.6, 3.1, 5.7, 7], [-0.6, 3.1, 5.7, 7]].slice(small ? 2 : 0).map(([x, y, z, power]) => {
    const light = new THREE.PointLight('#ffa45c', 0, 11, 2); light.position.set(x, y, z); scene.add(light)
    return { light, power }
  })

  // ---- drawing
  let composer: EffectComposer | null = null, bloom: UnrealBloomPass | null = null, ratio = Math.min(devicePixelRatio, small ? 1.6 : 2)
  if (!small) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
    composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.1, 0.5, 0.95)); composer.addPass(new OutputPass())
  }
  const resize = () => {
    const W = canvas.clientWidth || 1, H = canvas.clientHeight || 1, a = W / H
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer?.setPixelRatio(ratio); composer?.setSize(W, H)
    camera.aspect = a; camera.fov = a >= 1.6 ? 36 : Math.min(58, 2 * Math.atan(Math.tan(18 * Math.PI / 180) * 1.6 / a) * 180 / Math.PI)
    // leave room for the words: left on wide screens, below on tall ones
    if (a > 1) camera.setViewOffset(W, H, -W * 0.13, 0, W, H); else camera.setViewOffset(W, H, 0, H * 0.17, W, H)
  }
  const eye = [0, 0, 0, 0, 0, 0], state = { t: 0, yaw: 0, pitch: 0, dragYaw: 0, dragPitch: 0, own: 4 }

  // s is how much of the house stands: 1 foundation, 2 frame, 3 blocks, 4 finished
  function build(s: number, t: number) {
    const during = (p: Part, a: number, b: number, c = 99, d = 100) => p.set(Math.min(seg(s, a, b), 1 - seg(s, c, d)))
    during(footings, 0.05, 0.7); during(starters, 0.4, 0.95); during(boards, 0.2, 0.55, 1, 1.12)
    during(plinth, 1, 1.15); during(cols1, 1.04, 1.36); during(props1, 1.3, 1.48, 2, 2.2); during(slab1, 1.42, 1.6)
    during(cols2, 1.58, 1.8); during(props2, 1.72, 1.88, 2.1, 2.3); during(slab2, 1.84, 2); during(crown, 1.9, 2, 3.02, 3.14)
    during(pile, 1.9, 2.05, 2.7, 3); during(brickwork, 2.08, 2.95); during(scaffold, 2.42, 2.6, 3.42, 3.6); during(decks, 2.5, 2.66, 3.38, 3.52)
    const up = seg(s, 3.02, 3.4)
    plaster.set(up > 0 ? 1 : 0); plaster.clip.value = up === 1 ? 999 : mix(-0.6, 10.4, up)
    during(brick, 3.3, 3.62); during(frame, 3.42, 3.66); during(glass, 3.42, 3.66); during(door, 3.55, 3.7); during(rail, 3.5, 3.7); during(path, 3.6, 3.85); during(charpai, 3.85, 3.97)
    inside.set(s > 3.4 ? 1 : 0); curtains.set(s > 3.66 ? 1 : 0); spots.set(s > 3.6 ? 1 : 0)
    world.green.value = ease(seg(s, 3.55, 4)); lawn.visible = world.green.value > 0; hedge.value = ease(seg(s, 3.7, 4)); world.roof.value = seg(s, 1.45, 1.6) * 0.6 + seg(s, 2.2, 2.9) * 0.4
    const sand = 1 - ease(seg(s, 2.6, 3.6)); heap.visible = sand > 0; heap.scale.setScalar(Math.max(sand, 0.001))

    // the truck comes, waits and goes
    const x = mix(mix(-62, STOP, 1 - (1 - seg(t, 0.8, 1.3)) ** 2), 70, seg(t, 1.85, 2.5) ** 2), un = seg(t, 1.32, 1.82), rewind = t < 1
    truck.visible = t > 0.75 && t < 2.6; truck.position.set(x, calm ? 0 : Math.sin(x * 2.1) * 0.012, LANE)
    for (const w of wheels) w.rotation.z = -x / 0.5
    pallet.set(s < 3.55 && !(rewind && t < 0.6) ? 1 : 0)
    const used = seg(s, 0.1, 3.5) * (BAGS + 6)
    for (let i = 0; i < BAGS; i++) {
      const H = home(i), B = onBed(i), off = ease(clamp(un * 1.5 - (1 - i / BAGS) * 0.5)), away = rewind ? 0 : ease(clamp((used - (BAGS - i)) / 6)), G = goal(i, s)
      let px = mix(x + B[0], H[0], off), py = mix(B[1], H[1], off) + Math.sin(off * Math.PI) * 1.6, pz = mix(LANE + B[2], H[2], off), k = t < 0.75 ? 0 : 1
      if (away > 0) { px = mix(px, G[0], away); py = mix(py, G[1], away) + Math.sin(away * Math.PI) * 3.2; pz = mix(pz, G[2], away); k = 1 - seg(away, 0.82, 1) }
      bags.setMatrixAt(i, bM.compose(bv.set(px, py, pz), bq.setFromEuler(be.set(away * 5, turned[i] + away * 3, off * (1 - off) * 3)), bs.setScalar(Math.max(k, 0.0001))))
    }
    bags.instanceMatrix.needsUpdate = true
  }

  let slow = 0, drawnFrames = 0, last = 0
  return {
    count: COUNT,
    resize,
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
      build(s, t)
      let i = 0
      while (i < DAY.length - 2 && t > DAY[i + 1][0]) i++
      if (t >= 7) sky.set('dusk', 'noon', free * seg(s, 3.95, 3.5)); else sky.set(DAY[i][1], DAY[i + 1][1], ease(seg(t, DAY[i][0], DAY[i + 1][0])))
      const dusk = seg(sky.night.value, 0.1, 0.7), on = dusk * seg(s, 3.65, 3.95)
      for (const { light, power } of lamps) light.intensity = power * on
      inside.material.emissiveIntensity = 0.62 * on; curtains.material.emissiveIntensity = 0.4 * on; spots.material.emissiveIntensity = 5 * on; farLit.material.emissiveIntensity = 0.8 * dusk

      along(t, eye)
      const far = camera.aspect < 1 ? 1.38 : 1, dx = (eye[0] - eye[3]) * far, dy = (eye[1] - eye[4]) * far, dz = (eye[2] - eye[5]) * far, rad = Math.hypot(dx, dy, dz)
      const yaw = Math.atan2(dx, dz) + (calm ? 0 : state.yaw) + (free > 0.5 ? state.dragYaw : clamp(state.dragYaw, -0.7, 0.7)), pitch = clamp(Math.asin(dy / rad) + (calm ? 0 : state.pitch) + state.dragPitch, -0.15, 1.2)
      camera.position.set(eye[3] + rad * Math.sin(yaw) * Math.cos(pitch), Math.max(0.6, eye[4] + rad * Math.sin(pitch)), eye[5] + rad * Math.cos(yaw) * Math.cos(pitch))
      camera.lookAt(eye[3], eye[4], eye[5])
      // walking round the house, trees step out of the way
      for (const w of wood) { const gone = free * seg(Math.cos(w.dir - yaw), 0.6, 0.85); w.show.value = 1 - gone; w.trunk.set(1 - gone) }
      if (bloom) bloom.strength = 0.06 + 0.3 * dusk
      if (composer) composer.render(dt); else renderer.render(scene, camera)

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
