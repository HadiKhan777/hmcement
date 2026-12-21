// Small modelling kit: shapes are collected by material and joined, so a detailed object costs a few draw calls.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type P3 = [number, number, number]
export const paint = (color: string, rough = 0.32) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.7, clearcoatRoughness: 0.18 })
export const matt = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
export const chrome = () => new THREE.MeshStandardMaterial({ color: '#d9d9d6', roughness: 0.16, metalness: 1 })
export const lamp = (color: string, power = 0) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.3 })

export class Model {
  private sets = new Map<THREE.Material, THREE.BufferGeometry[]>()
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler()
  put(g: THREE.BufferGeometry, mat: THREE.Material, at: P3 = [0, 0, 0], turn: P3 = [0, 0, 0], size: P3 = [1, 1, 1]) {
    const c = g.index ? g.toNonIndexed() : g.clone()
    for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv'].includes(k)) c.deleteAttribute(k)
    c.applyMatrix4(this.m.compose(new THREE.Vector3(...at), this.q.setFromEuler(this.e.set(...turn)), new THREE.Vector3(...size)))
    // shapes that close to a point can have an edge with no direction
    const n = c.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.1)) n.setXYZ(i, 0, 1, 0)
    if (!this.sets.has(mat)) this.sets.set(mat, [])
    this.sets.get(mat)!.push(c)
    return this
  }
  box(mat: THREE.Material, at: P3, size: P3, round = 0.02, turn?: P3) {
    const r = Math.min(round, Math.min(...size) * 0.45)
    return this.put(r > 0.004 ? new RoundedBoxGeometry(...size, 2, r) : new THREE.BoxGeometry(...size), mat, at, turn)
  }
  /** a rod between two points */
  rod(mat: THREE.Material, a: P3, b: P3, r: number, r2 = r, sides = 12) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), sides)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()))
    return this.put(g, mat, A.add(B).multiplyScalar(0.5).toArray() as P3)
  }
  /** a round shape from [radius, height] pairs */
  turned(mat: THREE.Material, at: P3, line: [number, number][], turn?: P3, sides = 32) { return this.put(new THREE.LatheGeometry(line.map((p) => new THREE.Vector2(...p)), sides), mat, at, turn) }
  /** a flat outline given thickness, centred on z */
  cut(mat: THREE.Material, shape: THREE.Shape, deep: number, at: P3, turn?: P3, bevel = 0.02) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, deep - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 20 })
    return this.put(g.translate(0, 0, -deep / 2 + bevel), mat, at, turn)
  }
  /** a slack line, or any bent tube */
  tube(mat: THREE.Material, pts: P3[], r: number, steps = 24, sides = 8) { return this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), steps, r, sides), mat) }
  build(to: THREE.Object3D = new THREE.Group()) {
    for (const [mat, list] of this.sets) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; to.add(m) }
    this.sets.clear()
    return to
  }
}

export function roundRect(w: number, h: number, r: number | [number, number, number, number]) {
  const [a, b, c, d] = typeof r === 'number' ? [r, r, r, r] : r, s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + a, -y); s.lineTo(x - b, -y); s.quadraticCurveTo(x, -y, x, -y + b); s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y)
  s.lineTo(-x + d, y); s.quadraticCurveTo(-x, y, -x, y - d); s.lineTo(-x, -y + a); s.quadraticCurveTo(-x, -y, -x + a, -y)
  return s
}
