// Labourers in shalwar kameez. Every limb is placed between two joints, so walking, bending and carrying need no rig.
import * as THREE from 'three'
import { Model, matt } from './model'

type P3 = [number, number, number]
export type Look = { cloth: string; wrap?: string; cap?: string; vest?: string; beard?: string; skin?: string; seed?: number }
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const UP = v(0, 1, 0), THIGH = 0.45, SHIN = 0.44

/** Cloth that hangs: a turned shape with folds that deepen towards the hem, flatter front to back. */
function drape(line: [number, number][], folds: number, deep: number, flat: number, seed: number) {
  const g = new THREE.LatheGeometry(line.map((p) => new THREE.Vector2(...p)), 40), p = g.attributes.position, top = line[line.length - 1][1], low = line[0][1]
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - (y - low) / (top - low), f = 1 + deep * k * (Math.sin(a * folds + seed) * 0.6 + Math.sin(a * (folds * 2 - 3) + seed * 3 + y * 6) * 0.4) + 0.02 * Math.sin(y * 38 + a * 3 + seed)
    p.setXYZ(i, x * f * flat, y, z * f)
  }
  g.computeVertexNormals(); return g
}

export function createPerson({ cloth, wrap, cap, vest, beard, skin = '#8a5a3c', seed = 0 }: Look, sack?: THREE.Mesh) {
  const group = new THREE.Group(), hips = new THREE.Group(), chest = new THREE.Group(), head = new THREE.Group(); group.add(hips); hips.add(chest); chest.add(head); head.position.set(0.02, 0.56, 0)
  const fab = matt(cloth, 0.95), flesh = matt(skin, 0.62), sole = matt('#33241b', 0.8), hair = matt(beard || '#1a1412', 0.95), turban = matt(wrap || cap || cloth, 0.95), over = matt(vest || cloth, 0.9), eye = matt('#120d0b', 0.3)
  // chest, collar and buttons, with the long shirt hanging from the hips
  const c = new Model()
  c.put(drape([[0.165, -0.02], [0.16, 0.1], [0.172, 0.24], [0.185, 0.36], [0.165, 0.44], [0.1, 0.49], [0.06, 0.51]], 5, 0.05, 0.68, seed), fab)
  if (vest) c.put(drape([[0.178, 0.02], [0.175, 0.12], [0.186, 0.25], [0.195, 0.36], [0.17, 0.445]], 5, 0.03, 0.72, seed), over)
  c.turned(fab, [0.012, 0.49, 0], [[0.066, 0], [0.07, 0.03], [0.062, 0.035]]).rod(flesh, [0.012, 0.48, 0], [0.02, 0.58, 0], 0.052, 0.05, 14); for (let i = 0; i < 3; i++) c.put(new THREE.SphereGeometry(0.008, 8, 6), eye, [0.128 - i * 0.004, 0.4 - i * 0.07, 0])
  for (const s of [-1, 1]) c.put(new THREE.SphereGeometry(0.075, 16, 12), vest ? over : fab, [0, 0.42, s * 0.165], [0, 0, 0], [0.9, 0.85, 0.9])
  c.build(chest)
  const hem = new THREE.Group(), h = new Model(); h.put(drape([[0.235, -0.5], [0.222, -0.38], [0.2, -0.2], [0.178, -0.04], [0.166, 0.06]], 7, 0.1, 0.72, seed + 2), fab); h.build(hem); (hem.children[0] as THREE.Mesh).material = Object.assign(fab.clone(), { side: THREE.DoubleSide }); hips.add(hem)
  // head: skull, jaw, nose, brow, ears, eyes, moustache or beard, and a wound cloth or a cap
  const f = new Model()
  f.put(new THREE.SphereGeometry(0.098, 24, 18), flesh, [0, 0.1, 0], [0, 0, 0], [1.02, 1.14, 0.84]).put(new THREE.SphereGeometry(0.072, 20, 14), flesh, [0.026, 0.035, 0], [0, 0, 0], [0.95, 0.85, 0.86]).put(new THREE.ConeGeometry(0.017, 0.052, 10), flesh, [0.103, 0.082, 0], [0, 0, -0.32]).put(new THREE.SphereGeometry(0.014, 10, 8), flesh, [0.108, 0.062, 0], [0, 0, 0], [1, 0.8, 1.35])
  for (const s of [-1, 1]) f.put(new THREE.SphereGeometry(0.024, 10, 8), flesh, [-0.005, 0.085, s * 0.083], [0, 0, 0], [0.7, 1.25, 0.4]).put(new THREE.SphereGeometry(0.0095, 10, 8), eye, [0.088, 0.108, s * 0.034]).put(new THREE.SphereGeometry(0.02, 10, 6), hair, [0.09, 0.128, s * 0.034], [0, s * 0.35, 0], [0.35, 0.22, 1.1])
  f.put(new THREE.SphereGeometry(0.026, 12, 8), hair, [0.093, 0.045, 0], [0, 0, 0], [0.5, 0.3, 1.25])
  if (beard) f.put(new THREE.SphereGeometry(0.076, 20, 14), hair, [0.026, 0.008, 0], [0, 0, 0.1], [0.98, 0.86, 0.9])
  if (wrap) { for (let i = 0; i < 5; i++) f.put(new THREE.TorusGeometry(0.094 - i * 0.012, 0.026, 8, 28), turban, [-0.004, 0.15 + i * 0.02, 0], [Math.PI / 2 + 0.16 * Math.sin(i * 2.1 + seed), 0.14 * Math.cos(i * 1.7), 0], [1.06, 0.94, 1]); f.put(new THREE.SphereGeometry(0.075, 16, 10), turban, [-0.01, 0.2, 0], [0, 0, 0], [1, 0.6, 0.9]).tube(turban, [[-0.09, 0.15, 0.03], [-0.13, 0.08, 0.05], [-0.13, -0.05, 0.06], [-0.15, -0.14, 0.05]], 0.022, 10, 6) }
  else { f.put(new THREE.SphereGeometry(0.103, 22, 12, 0, 6.3, 0, 1.5), hair, [-0.008, 0.112, 0], [0, 0, 0.22], [1.02, 1.12, 0.88]); if (cap) f.turned(turban, [-0.004, 0.165, 0], [[0.099, -0.02], [0.101, 0.03], [0.092, 0.055], [0, 0.06]]) }
  f.build(head)
  const limb = (to: THREE.Object3D, make: (m: Model) => void) => { const g = new THREE.Group(), m = new Model(); make(m); m.build(g); to.add(g); return g }
  const set = (g: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { g.position.copy(a); g.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()) }
  const arms = [-1, 1].map((s) => ({ s,
    up: limb(chest, (m) => m.put(drape([[0.05, 0.3], [0.058, 0.2], [0.064, 0.08], [0.06, -0.01]].reverse() as [number, number][], 3, 0.06, 1, seed + s), fab)),
    low: limb(chest, (m) => m.put(drape([[0.056, -0.02], [0.05, 0.1], [0.047, 0.2], [0.05, 0.23]], 3, 0.08, 1, seed - s), fab).rod(flesh, [0, 0.2, 0], [0, 0.27, 0], 0.026, 0.024, 10).put(new THREE.SphereGeometry(0.04, 12, 8), flesh, [0, 0.3, 0], [0, 0, 0], [0.55, 1.15, 0.95]).put(new THREE.BoxGeometry(0.03, 0.06, 0.066), flesh, [0.012, 0.345, 0], [0, 0, -0.4])) }))
  const legs = [-1, 1].map((s) => ({ s,
    up: limb(hips, (m) => m.put(drape([[0.13, -0.03], [0.132, 0.12], [0.118, 0.3], [0.112, 0.47]], 4, 0.1, 1, seed + s * 2), fab)),
    low: limb(hips, (m) => m.put(drape([[0.112, -0.03], [0.108, 0.12], [0.1, 0.24], [0.07, 0.35], [0.062, 0.38]], 5, 0.1, 1, seed + s), fab).rod(flesh, [0, 0.36, 0], [0, SHIN, 0], 0.034, 0.032, 10)),
    foot: limb(group, (m) => m.box(sole, [0.055, -0.062, 0], [0.27, 0.022, 0.1], 0.01).put(new THREE.SphereGeometry(0.05, 14, 10), flesh, [0.07, -0.03, 0], [0, 0, -0.12], [2.05, 0.62, 0.86]).put(new THREE.TorusGeometry(0.05, 0.011, 6, 18, 3.3), sole, [0.095, -0.05, 0], [0, Math.PI / 2, 0], [0.92, 0.85, 1]).put(new THREE.SphereGeometry(0.038, 10, 8), flesh, [-0.015, -0.03, 0])) }))
  if (sack) { chest.add(sack); sack.position.set(-0.2, 0.43, 0); sack.rotation.set(0, Math.PI / 2, 0); sack.rotation.order = 'ZYX'; sack.rotation.z = Math.PI / 2 - 0.12 }
  const at = (a: P3, b: P3, k: number, s: number) => v(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (a[2] + (b[2] - a[2]) * k) * s)
  const now = { bend: 0, load: 0, reach: 0, go: 0 }
  return {
    group,
    /** walked: metres so far; bend: how far over; load: carrying on the back; reach: hands to something in front */
    pose({ walked = 0, moving = 0, bend = 0, load = 0, reach = 0, sit = false, time = 0, k = 1 }: { walked?: number; moving?: number; bend?: number; load?: number; reach?: number; sit?: boolean; time?: number; k?: number }) {
      now.bend += (bend - now.bend) * k; now.load += (load - now.load) * k; now.reach += (reach - now.reach) * k; now.go += (moving - now.go) * k
      const ph = walked * 4.9 + seed, go = now.go, low = 0.05 * now.load + 0.2 * Math.max(0, now.bend - 0.75), hipY = (sit ? 0.12 : 0.93) - low - go * 0.018 * (1 + Math.cos(ph * 2)), lean = now.bend + 0.05 * go + 0.012 * Math.sin(time * 1.6 + seed)
      hips.position.set(-0.28 * Math.max(0, now.bend - 0.35), hipY, 0.018 * go * Math.sin(ph)); chest.rotation.set(0.03 * go * Math.sin(ph), 0.09 * go * Math.sin(ph), -lean); hem.rotation.z = -0.32 * now.bend + 0.05 * go * Math.sin(ph * 2); hem.visible = !sit
      head.rotation.z = 0.55 * now.bend + 0.02 * Math.sin(time + seed); head.rotation.y = 0.14 * Math.sin(time * 0.5 + seed * 2) * (1 - now.load); if (sack) sack.visible = load > 0
      for (const l of legs) {
        const p = ph + (l.s > 0 ? Math.PI : 0), hip = v(0, 0, l.s * 0.085), foot = sit ? v(0.42, -0.4, l.s * 0.12) : v(0.32 * go * Math.cos(p) + (1 - go) * 0.05 * l.s - hips.position.x, 0.075 + 0.11 * go * Math.max(0, -Math.sin(p)) - hipY, l.s * (0.1 + 0.03 * (1 - go)))
        const d = foot.clone().sub(hip), n = Math.min(d.length(), THIGH + SHIN - 0.004), a = Math.acos(THREE.MathUtils.clamp((THIGH ** 2 + n * n - SHIN ** 2) / (2 * THIGH * n), -1, 1)), base = Math.atan2(d.y, d.x) + a, knee = v(hip.x + Math.cos(base) * THIGH, hip.y + Math.sin(base) * THIGH, (hip.z + foot.z) / 2 + l.s * 0.015)
        set(l.up, hip, knee); set(l.low, knee, foot); l.foot.position.copy(foot).add(hips.position); l.foot.rotation.z = sit ? 0 : -0.55 * go * Math.max(0, Math.sin(p + 0.9)) * (Math.cos(p) < 0 ? 1 : -0.3)
      }
      for (const m of arms) {
        const w = 0.2 * go * Math.sin(ph + (m.s > 0 ? 0 : Math.PI)), shoulder = v(0, 0.415, m.s * 0.185)
        let elbow = at([-0.03 + w * 0.5, 0.16, 0.245], [0.14, 0.3, 0.33], now.load, m.s), hand = at([0.04 + w * 1.4, -0.08, 0.245], [-0.1, 0.47, 0.37], now.load, m.s)
        if (now.reach > 0) { elbow = elbow.lerp(v(0.2, 0.27, m.s * 0.24), now.reach); hand = hand.lerp(v(0.42, 0.24, m.s * 0.17), now.reach) }
        elbow.sub(shoulder).setLength(0.28).add(shoulder); set(m.up, shoulder, elbow); set(m.low, elbow, hand)
      }
    },
  }
}
