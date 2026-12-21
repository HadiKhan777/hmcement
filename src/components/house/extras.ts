// Everything around the structure: furniture, fittings, garden wall, mixer, street and trees.
import * as THREE from 'three'
import { drawn } from './kit'
import { Model, lamp, matt, paint } from './model'

type P3 = [number, number, number]
type Rnd = (a: number, b: number) => number

const picture = (a: string, b: string, c: string) => drawn(256, 320, (x, w, h) => {
  x.fillStyle = '#f3ead9'; x.fillRect(0, 0, w, h); x.fillStyle = a; x.beginPath(); x.arc(w * 0.62, h * 0.34, w * 0.19, 0, 7); x.fill()
  x.fillStyle = b; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.62); x.quadraticCurveTo(w * 0.35, h * 0.4, w, h * 0.7); x.lineTo(w, h); x.fill(); x.fillStyle = c; x.beginPath(); x.moveTo(0, h); x.lineTo(0, h * 0.8); x.quadraticCurveTo(w * 0.6, h * 0.62, w, h * 0.86); x.lineTo(w, h); x.fill()
})

/** Rooms behind the front windows. Floor heights are passed in; the back wall is at z = -0.2. */
export function rooms(F0: number, F1: number) {
  const g = new THREE.Group(), m = new Model(), cloth = matt('#8a9a8c', 0.95), rust = matt('#a8562f', 0.95), cream = matt('#e9dcc4', 0.95), oak = matt('#8b5e38', 0.6), dark = matt('#2c2520', 0.6), leaf = matt('#4d6b35', 0.8), pot = matt('#b9674a', 0.85), gold = matt('#b98b3e', 0.3, 0.8), glow = lamp('#ffd7a0', 0), rug = matt('#7d3b2c', 1)
  const art = [picture('#d2692f', '#36584d', '#1f3a36'), picture('#e6b450', '#8d3b2a', '#4a211b'), picture('#3d6e8c', '#d8a05c', '#8a5a2c')].map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.7 }))
  const sofa = (x: number, y: number, z: number, w: number, mat: THREE.Material) => { m.box(mat, [x, y + 0.27, z], [w, 0.3, 0.86], 0.08).box(mat, [x, y + 0.62, z - 0.34], [w, 0.62, 0.22], 0.1); for (const s of [-1, 1]) m.box(mat, [x + s * (w / 2 - 0.1), y + 0.46, z], [0.22, 0.42, 0.88], 0.09).box(cream, [x + s * w * 0.27, y + 0.62, z - 0.12], [0.44, 0.4, 0.15], 0.07, [-0.25, 0, s * 0.1]) }
  const frame = (i: number, x: number, y: number, w: number) => { m.box(dark, [x, y, -0.11], [w + 0.08, w * 1.25 + 0.08, 0.04], 0.008).put(new THREE.PlaneGeometry(w, w * 1.25), art[i % 3], [x, y, -0.085]) }
  const pendant = (x: number, y: number, z: number, drop: number, r: number) => { m.rod(dark, [x, y, z], [x, y - drop, z], 0.008, 0.008, 6).turned(gold, [x, y - drop, z], [[0.02, 0.05], [r * 0.5, 0.02], [r, -r * 0.7]]).put(new THREE.SphereGeometry(r * 0.55, 20, 14), glow, [x, y - drop - r * 0.45, z]) }
  const plant = (x: number, y: number, z: number, h: number) => { m.turned(pot, [x, y, z], [[0, 0], [0.13, 0], [0.19, 0.32], [0.2, 0.36], [0.17, 0.36], [0.16, 0.3], [0, 0.3]]); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.18 + (i % 4) * 0.09, t = h * (0.55 + ((i * 7) % 5) / 11); m.tube(leaf, [[x, y + 0.3, z], [x + Math.cos(a) * r * 0.4, y + t * 0.8, z + Math.sin(a) * r * 0.4], [x + Math.cos(a) * r, y + t, z + Math.sin(a) * r]], 0.008, 8, 5); m.put(new THREE.SphereGeometry(0.14, 10, 6), leaf, [x + Math.cos(a) * r * 1.15, y + t, z + Math.sin(a) * r * 1.15], [0.3, -a, 0.5], [1.3, 0.12, 0.6]) } }
  const floorLamp = (x: number, y: number, z: number) => { m.turned(dark, [x, y, z], [[0, 0.03], [0.14, 0.02], [0.14, 0]]).rod(gold, [x, y, z], [x, y + 1.45, z], 0.012).turned(glow, [x, y + 1.4, z], [[0.2, 0], [0.13, 0.3]]) }
  // ground, left: sitting room
  sofa(-4.1, F0, 1.2, 2.1, cloth); m.box(rug, [-4, F0 + 0.012, 2.3], [2.7, 0.02, 1.7], 0.004).turned(oak, [-4, F0, 2.4], [[0.03, 0], [0.05, 0.36], [0.44, 0.38], [0.44, 0.42], [0, 0.42]]); frame(0, -4.7, F0 + 1.75, 0.62); frame(1, -3.75, F0 + 1.75, 0.62); floorLamp(-5.45, F0, 1.5); plant(-2.6, F0, 2.6, 1.3); pendant(-4, F1 - 0.3, 2.3, 0.55, 0.24)
  // hall behind the door
  frame(2, 0.6, F0 + 1.6, 0.7); m.box(oak, [0.6, F0 + 0.78, 0.15], [1.3, 0.05, 0.36], 0.01).turned(pot, [0.95, F0 + 0.8, 0.12], [[0.05, 0], [0.11, 0.1], [0.06, 0.24], [0.08, 0.28]]); for (const x of [0.05, 1.15]) m.box(oak, [x, F0 + 0.39, 0.15], [0.05, 0.78, 0.3], 0.01); pendant(0.5, F1 - 0.3, 2.2, 0.5, 0.18)
  // ground, right: dining
  m.box(oak, [4, F0 + 0.74, 2.1], [1.9, 0.05, 0.95], 0.02); for (const x of [-0.8, 0.8]) for (const z of [-0.36, 0.36]) m.box(oak, [4 + x, F0 + 0.37, 2.1 + z], [0.06, 0.74, 0.06], 0.01); for (const x of [-0.5, 0.5]) for (const s of [-1, 1]) m.box(dark, [4 + x, F0 + 0.45, 2.1 + s * 0.72], [0.44, 0.05, 0.42], 0.02).box(dark, [4 + x, F0 + 0.72, 2.1 + s * 0.92], [0.44, 0.5, 0.04], 0.02); pendant(3.6, F1 - 0.3, 2.1, 0.8, 0.17); pendant(4.4, F1 - 0.3, 2.1, 0.8, 0.17); frame(2, 4, F0 + 1.75, 0.9)
  // upstairs: shelves, armchair, lamps
  m.box(oak, [-4.1, F1 + 1.15, 0], [2.3, 2.1, 0.06], 0.01); for (let k = 0; k < 5; k++) m.box(oak, [-4.1, F1 + 0.12 + k * 0.51, 0.17], [2.3, 0.04, 0.32], 0.006)
  const covers = [rust, cream, cloth, dark, gold, leaf]; for (let k = 0; k < 4; k++) for (let i = 0, x = -5.15; x < -3.15; i++) { const w = 0.035 + ((i * 7 + k * 3) % 5) * 0.012, h = 0.24 + ((i * 5 + k) % 4) * 0.035; if ((i + k * 3) % 9 > 1) m.box(covers[(i * 5 + k * 2) % 6], [x, F1 + 0.14 + k * 0.51 + h / 2, 0.17], [w - 0.004, h, 0.2], 0.003); x += w }
  sofa(-1.2, F1, 1.4, 1.9, rust); frame(1, -1.6, F1 + 1.75, 0.6); frame(0, -0.75, F1 + 1.75, 0.6); plant(-2.5, F1, 1.3, 1.5); pendant(-1.2, F2(F1), 2.2, 0.6, 0.26); pendant(-4, F2(F1), 2.2, 0.6, 0.26); floorLamp(4.9, F1, 1.6); sofa(3.9, F1, 1.2, 1.5, cream); frame(2, 3.9, F1 + 1.75, 0.7)
  m.build(g)
  return { group: g, glow }
}
const F2 = (F1: number) => F1 + 2.9

/** Lights, pipes and machines fixed to the outside. */
export function fittings(roof: number) {
  const g = new THREE.Group(), m = new Model(), black = matt('#24201d', 0.45, 0.5), white = matt('#e6e4de', 0.45), grey = matt('#9a9c9b', 0.5, 0.4), glow = lamp('#ffce8a', 0), blue = matt('#2e6da4', 0.42), cell = new THREE.MeshPhysicalMaterial({ color: '#0d1b36', roughness: 0.12, metalness: 0.4, clearcoat: 1 }), alu = matt('#c3c6c8', 0.35, 0.8), clay = matt('#b2603f', 0.9), oak = matt('#8a4d2a', 0.5), brass = matt('#b98b3e', 0.3, 0.9)
  // lanterns beside the door, and a name plate
  for (const x of [-1.55, 1.62]) { m.box(black, [x, 2.35, 4.6], [0.12, 0.3, 0.05], 0.01).box(black, [x, 2.55, 4.7], [0.2, 0.03, 0.2], 0.008).box(black, [x, 2.13, 4.7], [0.17, 0.025, 0.17], 0.006).box(glow, [x, 2.34, 4.7], [0.12, 0.38, 0.12], 0.015); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(black, [x + a * 0.075, 2.34, 4.7 + b * 0.075], [0.014, 0.4, 0.014], 0) }
  m.box(brass, [1.62, 1.72, 4.585], [0.3, 0.17, 0.02], 0.006).box(black, [1.62, 1.45, 4.59], [0.09, 0.13, 0.03], 0.01)
  // rain pipes
  for (const [x, z] of [[-5.75, 4.66], [6.02, 4.75]]) { m.rod(white, [x, 0.12, z], [x, roof - 0.35, z], 0.045, 0.045, 16); for (const y of [0.9, 2.6, 4.4, 5.9]) m.turned(grey, [x, y, z], [[0.045, -0.03], [0.058, -0.03], [0.058, 0.03], [0.045, 0.03]]); m.tube(white, [[x, 0.16, z], [x, 0.09, z + 0.04], [x, 0.07, z + 0.2]], 0.045, 10, 12) }
  // cooling units on the side wall
  for (const [y, z] of [[2.5, 0], [5.7, 0]]) {
    const x = -6.42; m.box(white, [x, y, z], [0.32, 0.6, 0.86], 0.03); m.put(new THREE.CylinderGeometry(0.235, 0.235, 0.012, 32), black, [x - 0.162, y, z - 0.1], [0, 0, Math.PI / 2]); for (let i = 0; i < 6; i++) m.put(new THREE.TorusGeometry(0.04 + i * 0.038, 0.005, 5, 32), alu, [x - 0.172, y, z - 0.1], [0, Math.PI / 2, 0]); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; m.rod(alu, [x - 0.175, y, z - 0.1], [x - 0.175, y + Math.sin(a) * 0.235, z - 0.1 + Math.cos(a) * 0.235], 0.004, 0.004, 4) }
    for (const s of [-0.3, 0.3]) m.box(grey, [x + 0.08, y - 0.33, z + s], [0.42, 0.03, 0.04], 0.006).rod(grey, [x - 0.1, y - 0.33, z + s], [-6.18, y - 0.62, z + s], 0.012); m.tube(white, [[x + 0.02, y - 0.15, z + 0.43], [x + 0.1, y - 0.2, z + 0.6], [-6.2, y + 0.1, z + 0.66], [-6.2, y + 0.55, z + 0.66]], 0.022)
  }
  // roof: water tank on its stand, sun panels, dish, door to the stairs
  const T: P3 = [4.4, roof + 2.72, -2.3]; for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) m.box(grey, [T[0] + x, T[1] + 0.2, T[2] + z], [0.07, 0.42, 0.07], 0.01); m.box(grey, [T[0], T[1] + 0.42, T[2]], [1.15, 0.05, 1.15], 0.01)
  const tank: [number, number][] = [[0, 0], [0.56, 0], [0.58, 0.04]]; for (let i = 0; i < 6; i++) tank.push([0.58, 0.08 + i * 0.17], [0.605, 0.12 + i * 0.17], [0.605, 0.17 + i * 0.17], [0.58, 0.21 + i * 0.17]); tank.push([0.56, 1.12], [0.4, 1.26], [0.24, 1.32], [0.24, 1.38], [0, 1.4]); m.turned(blue, [T[0], T[1] + 0.45, T[2]], tank, undefined, 40).rod(white, [T[0] - 0.62, T[1] + 0.6, T[2]], [T[0] - 0.62, roof + 0.1, T[2]], 0.025)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -4.7 + i * 1.12, z = -0.2 - j * 1.8, y = roof + 0.98 + j * 0.62; m.box(alu, [x, y, z], [1.06, 0.045, 1.76], 0.008, [0.35, 0, 0]).box(cell, [x, y + 0.026, z + 0.009], [1.0, 0.012, 1.7], 0.003, [0.35, 0, 0]); for (let k = 1; k < 6; k++) m.box(alu, [x - 0.5 + k / 6, y + 0.034, z + 0.012], [0.006, 0.004, 1.7], 0, [0.35, 0, 0]) }
  for (const x of [-5.1, -3.5, -1.9, -0.9]) { m.rod(grey, [x, roof, 0.6], [x, roof + 0.66, 0.6], 0.025); m.rod(grey, [x, roof, -2.7], [x, roof + 1.85, -2.7], 0.025); m.rod(grey, [x, roof + 0.62, 0.68], [x, roof + 1.86, -2.75], 0.022) }
  m.turned(white, [0.8, roof + 1.5, -3.6], [[0, 0], [0.2, 0.03], [0.38, 0.11], [0.5, 0.21]], [1.05, 0, 0.5]).rod(grey, [0.8, roof, -3.6], [0.8, roof + 1.5, -3.6], 0.03)
  m.box(oak, [1.46, roof + 1.05, -1.2], [0.05, 2.05, 0.92], 0.01).box(black, [1.42, roof + 1.05, -0.86], [0.05, 0.16, 0.03], 0.008)
  // clay pots by the steps
  for (const [x, k] of [[-2.05, 1], [2.05, 1], [-2.5, 0.7]]) m.turned(clay, [x, 0.02, 6.55 + (1 - k)], ([[0, 0], [0.17, 0], [0.2, 0.05], [0.28, 0.4], [0.31, 0.42], [0.31, 0.5], [0.26, 0.5], [0.25, 0.44], [0, 0.42]] as [number, number][]).map(([a, b]) => [a * k, b * k]))
  m.build(g)
  return { group: g, glow }
}

/** Low front wall with a gate, taller sides, and lamps on the pillars. */
export function garden() {
  const g = new THREE.Group(), m = new Model(), white = matt('#e8e1d3', 0.85), cap = matt('#8d8273', 0.8), iron = matt('#221f1d', 0.4, 0.6), glow = lamp('#ffce8a', 0)
  const sides: THREE.Object3D[] = [] // left, right, back
  const Z = 12.75, pillar = (x: number, h: number, light = true) => { m.box(white, [x, h / 2, Z], [0.46, h, 0.46], 0.02).box(cap, [x, h + 0.04, Z], [0.58, 0.09, 0.58], 0.025).box(cap, [x, 0.09, Z], [0.54, 0.18, 0.54], 0.02); if (light) m.box(iron, [x, h + 0.12, Z], [0.2, 0.05, 0.2], 0.01).box(glow, [x, h + 0.29, Z], [0.15, 0.28, 0.15], 0.03).box(iron, [x, h + 0.45, Z], [0.23, 0.04, 0.23], 0.012) }
  for (const s of [-1, 1]) {
    m.box(white, [s * 9.6, 0.24, Z], [14.4, 0.48, 0.22], 0.015).box(cap, [s * 9.6, 0.51, Z], [14.4, 0.06, 0.3], 0.015); m.box(iron, [s * 9.6, 0.98, Z], [14.4, 0.035, 0.035], 0.006); for (let i = 0; i < 96; i++) m.box(iron, [s * (2.5 + i * 0.149), 0.75, Z], [0.016, 0.44, 0.016], 0)
    pillar(s * 2.2, 1.5); for (const x of [6.9, 11.8]) pillar(s * x, 1.12, false); pillar(s * 17, 1.5)
    sides.push(new Model().box(white, [s * 17, 1, 1.8], [0.22, 2, 21.6], 0.015).box(cap, [s * 17, 2.03, 1.8], [0.32, 0.07, 21.6], 0.015).build())
    // gate leaf, standing open
    const c: P3 = [s * 2.0, 0.72, Z - 0.98]; for (const y of [0.12, 0.72, 1.3]) m.box(iron, [c[0], y, c[2]], [0.04, 0.045, 1.85], 0.008); for (let i = 0; i < 15; i++) m.box(iron, [c[0], 0.78 - (Math.abs(i - 7) / 7) * 0.05, Z - 0.1 - i * 0.126], [0.018, 1.3 - (Math.abs(i - 7) / 7) * 0.1, 0.018], 0)
  }
  sides.push(new Model().box(white, [0, 1, -9], [34, 2, 0.22], 0.015).box(cap, [0, 2.03, -9], [34, 0.07, 0.32], 0.015).build()); g.add(...sides)
  m.build(g)
  return { group: g, glow, sides }
}

/** Concrete mixer: the drum turns, bags are tipped into its mouth at `mouth`. */
export function mixer(at: P3) {
  const g = new THREE.Group(), m = new Model(), d = new Model(), org = paint('#d9601a', 0.5), black = matt('#1c1a19', 0.85), steel = matt('#5c5a57', 0.55, 0.6), drum = new THREE.Group(), tip = new THREE.Group(); g.position.set(...at)
  m.rod(steel, [-0.75, 0.45, 0], [0.75, 0.45, 0], 0.045).rod(steel, [0.75, 0.45, 0], [1.75, 0.38, 0], 0.035).rod(steel, [1.7, 0, 0], [1.7, 0.42, 0], 0.03); for (const z of [-0.5, 0.5]) m.rod(steel, [-0.7, 0.36, z], [0.1, 1.05, z], 0.04).rod(steel, [0.8, 0.45, z * 0.6], [0.1, 1.05, z], 0.04)
  for (const z of [-0.56, 0.56]) { m.turned(black, [-0.7, 0.33, z], [[0.2, -0.07], [0.3, -0.07], [0.33, -0.03], [0.33, 0.03], [0.3, 0.07], [0.2, 0.07]], [Math.PI / 2, 0, 0]).turned(org, [-0.7, 0.33, z], [[0.2, -0.04], [0.06, 0], [0.06, 0.08], [0, 0.09]], [z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]) } m.rod(steel, [-0.7, 0.33, -0.56], [-0.7, 0.33, 0.56], 0.03)
  m.box(org, [0.72, 0.78, 0], [0.5, 0.42, 0.44], 0.06).rod(black, [0.95, 0.95, 0.1], [0.95, 1.2, 0.1], 0.03); m.put(new THREE.TorusGeometry(0.34, 0.018, 8, 36), steel, [0.1, 1.05, 0.62]); for (const a of [0, 1.57]) m.rod(steel, [0.1 - Math.cos(a) * 0.34, 1.05 - Math.sin(a) * 0.34, 0.62], [0.1 + Math.cos(a) * 0.34, 1.05 + Math.sin(a) * 0.34, 0.62], 0.012); m.build(g)
  d.turned(org, [0, 0, 0], [[0, -0.42], [0.26, -0.42], [0.44, -0.22], [0.47, 0.02], [0.44, 0.14], [0.27, 0.5], [0.29, 0.53], [0.24, 0.52], [0.4, 0.13], [0.42, 0]], undefined, 40).turned(steel, [0, 0, 0], [[0.47, -0.03], [0.51, -0.03], [0.51, 0.05], [0.47, 0.05]], undefined, 40); for (let i = 0; i < 30; i++) { const a = i * Math.PI / 15; d.box(steel, [Math.cos(a) * 0.515, 0.01, Math.sin(a) * 0.515], [0.03, 0.08, 0.05], 0, [0, -a, 0]) } for (let i = 0; i < 3; i++) d.box(steel, [Math.cos(i * 2.09) * 0.3, 0, Math.sin(i * 2.09) * 0.3], [0.2, 0.6, 0.02], 0, [0, -i * 2.09, 0]); d.build(drum)
  tip.position.set(0.1, 1.05, 0); tip.rotation.z = 0.85; tip.add(drum); g.add(tip)
  return { group: g, drum, mouth: [at[0] - 0.32, at[1] + 1.45, at[2]] as P3 }
}

/** Kerbs, poles and slack wires along the road. */
export function street() {
  const m = new Model(), grey = matt('#a19b91', 0.92), dark = matt('#4a443e', 0.75), pot = matt('#6b3a26', 0.4), wire = matt('#151312', 0.7), steel = matt('#8c8f8e', 0.5, 0.5)
  for (let i = 0; i < 90; i++) m.box(i % 2 ? grey : dark, [-67 + i * 1.5, 0.06, 13.4], [1.48, 0.16, 0.16], 0.02)
  const tops: P3[] = []; for (const x of [-46, -20, 23, 52]) { const z = -10.6; m.rod(grey, [x, 0, z], [x, 8.4, z], 0.16, 0.1, 10); for (const y of [7.4, 8.0]) { m.box(dark, [x, y, z], [1.7, 0.1, 0.1], 0.01); for (const k of [-0.75, -0.3, 0.3, 0.75]) m.turned(pot, [x + k, y + 0.05, z], [[0.02, 0], [0.05, 0.03], [0.03, 0.06], [0.05, 0.09], [0, 0.13]], undefined, 12) } tops.push([x, 8.15, z]) }
  m.box(steel, [-20, 6.2, -10.3], [0.7, 0.9, 0.5], 0.05); for (let i = 0; i < 3; i++) for (const [k, y] of [[-0.75, 0], [-0.3, 0], [0.3, 0], [0.75, 0], [-0.75, -0.6], [0.75, -0.6]]) { const a = tops[i], b = tops[i + 1]; m.tube(wire, [0, 0.25, 0.5, 0.75, 1].map((t) => [a[0] + (b[0] - a[0]) * t + k, a[1] + y - 4 * 0.75 * t * (1 - t), a[2]] as P3), 0.012, 20, 4) }
  return m.build()
}

/** A trunk that keeps dividing. Returns the wood and the points where leaves grow. */
export function branches(s: number, r: Rnd) {
  const m = new Model(), bark = matt('#5b4636', 0.95), tips: P3[] = [], v = new THREE.Vector3()
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const mid = from.clone().addScaledVector(dir, len * 0.5).add(v.set(r(-1, 1), r(-0.3, 0.3), r(-1, 1)).multiplyScalar(len * 0.07)), to = from.clone().addScaledVector(dir, len)
    m.rod(bark, from.toArray() as P3, mid.toArray() as P3, rad, rad * 0.85, depth > 2 ? 10 : 5).rod(bark, mid.toArray() as P3, to.toArray() as P3, rad * 0.85, rad * 0.68, depth > 2 ? 10 : 5)
    if (depth < 3) tips.push(to.toArray() as P3, mid.toArray() as P3)
    if (!depth) return
    const n = depth > 3 ? 4 : 3
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r(-0.5, 0.5), up = depth > 3 ? r(0.7, 1) : r(0.15, 0.75); grow(to.clone().addScaledVector(dir, -len * r(0, 0.18)), new THREE.Vector3(Math.cos(a), up, Math.sin(a)).normalize().lerp(dir, 0.3).normalize(), len * r(0.6, 0.8), rad * 0.6, depth - 1) }
  }
  grow(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(r(-0.06, 0.06), 1, r(-0.06, 0.06)).normalize(), 2.1 * s, 0.17 * s, 4)
  return { wood: m.build(), tips }
}

/** One twig with its leaves, used for every bunch of leaves. */
export const sprig = () => drawn(256, 256, (c, w, h) => {
  c.fillStyle = 'rgba(110,140,60,.004)'; c.fillRect(0, 0, w, h); c.strokeStyle = '#6b5a34'; c.lineWidth = 4; c.beginPath(); c.moveTo(w / 2, h); c.quadraticCurveTo(w * 0.46, h * 0.5, w * 0.54, h * 0.1); c.stroke()
  for (let i = 0; i < 15; i++) {
    const t = i / 14, y = h * (0.93 - t * 0.78), side = i === 14 ? 0 : i % 2 ? 1 : -1, x = w * (0.5 - 0.03 * Math.sin(t * 3)), len = h * (0.3 - t * 0.08), a = -Math.PI / 2 + side * (1.05 - t * 0.35), k = 0.78 + ((i * 7) % 5) * 0.07
    c.save(); c.translate(x, y); c.rotate(a); const g = c.createLinearGradient(0, -len * 0.25, 0, len * 0.25); g.addColorStop(0, `rgb(${150 * k},${186 * k},${84 * k})`); g.addColorStop(0.5, `rgb(${120 * k},${160 * k},${62 * k})`); g.addColorStop(1, `rgb(${98 * k},${138 * k},${50 * k})`)
    c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -len * 0.3, len * 0.75, -len * 0.22, len, 0); c.bezierCurveTo(len * 0.75, len * 0.22, len * 0.3, len * 0.3, 0, 0); c.fill(); c.strokeStyle = 'rgba(210,225,150,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(len * 0.92, 0); c.stroke(); c.restore()
  }
})
