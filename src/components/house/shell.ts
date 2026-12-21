// Curved bodywork. A surface turns two numbers into a point; panels, windows, rubber seals and lamps are outlines laid on that surface.
import * as THREE from 'three'

export type P2 = [number, number]
export type Surface = (a: number, b: number) => THREE.Vector3

/** corners with rounded ends, with extra points on long edges so the outline can follow a curve */
export function outline(corners: P2[], radius: number | number[]): P2[] {
  const out: P2[] = [], n = corners.length
  for (let i = 0; i < n; i++) {
    const p = corners[(i + n - 1) % n], c = corners[i], q = corners[(i + 1) % n], r = typeof radius === 'number' ? radius : radius[i]
    const lp = Math.hypot(p[0] - c[0], p[1] - c[1]), lq = Math.hypot(q[0] - c[0], q[1] - c[1]), a = Math.min(r / lp, 0.49), b = Math.min(r / lq, 0.49)
    const A: P2 = [c[0] + (p[0] - c[0]) * a, c[1] + (p[1] - c[1]) * a], B: P2 = [c[0] + (q[0] - c[0]) * b, c[1] + (q[1] - c[1]) * b]
    for (let k = 0; k <= 7; k++) { const t = k / 7, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * c[0] + t * t * B[0], u * u * A[1] + 2 * u * t * c[1] + t * t * B[1]]) }
    const rn = typeof radius === 'number' ? radius : radius[(i + 1) % n], e = Math.min(rn / lq, 0.49), C: P2 = [q[0] + (c[0] - q[0]) * e, q[1] + (c[1] - q[1]) * e], m = Math.floor(Math.hypot(C[0] - B[0], C[1] - B[1]) / 0.05)
    for (let k = 1; k < m; k++) out.push([B[0] + ((C[0] - B[0]) * k) / m, B[1] + ((C[1] - B[1]) * k) / m])
  }
  return out
}

export function inside(p: P2, line: P2[]) {
  let hit = false
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const a = line[i], b = line[j]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit }
  return hit
}

function finish(pos: number[], uv: number[], tris: number[], face: (i: number) => THREE.Vector3) {
  const v = (i: number) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
  for (let i = 0; i < tris.length; i += 3) { const a = v(tris[i]), n = v(tris[i + 1]).sub(a).cross(v(tris[i + 2]).sub(a)); if (n.dot(face(tris[i])) < 0) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]] }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(tris); g.computeVertexNormals(); return g
}

/** loops: [inset, height] rings from the outside in. fill closes the middle, following the curve. */
export function patch(on: Surface, line: P2[], loops: P2[], fill: boolean) {
  const n = line.length; let area = 0; for (let i = 0; i < n; i++) { const a = line[i], b = line[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1] }
  const turn = Math.sign(area), inn = line.map((_, i): P2 => { const a = line[(i + n - 1) % n], b = line[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [(-y / l) * turn, (x / l) * turn] })
  const mid: P2 = [line.reduce((s, p) => s + p[0], 0) / n, line.reduce((s, p) => s + p[1], 0) / n], xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0
  const body = on(mid[0] * 0.01, mid[1]).setY(mid[1]); body.x -= 1.2; body.z = 0
  const normal = (p: P2) => { const e = 0.004, a = on(p[0] + e, p[1]).sub(on(p[0] - e, p[1])), b = on(p[0], p[1] + e).sub(on(p[0], p[1] - e)), m = b.cross(a).normalize(), o = on(p[0], p[1]).sub(body); o.y = 0; return m.dot(o) < 0 ? m.negate() : m }
  const pos: number[] = [], uv: number[] = [], tris: number[] = [], up: THREE.Vector3[] = []
  const ring = (pts: P2[], off: number) => { for (const p of pts) { const m = normal(p), q = on(p[0], p[1]).addScaledVector(m, off); pos.push(q.x, q.y, q.z); uv.push((p[0] - x0) / w, (p[1] - y0) / h); up.push(m) } }
  const join = (r: number) => { for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + ((i + 1) % n); tris.push(a, b, a + n, b, b + n, a + n) } }
  // the hard corner between rings needs its own points, so each strip is separate
  let r = 0; let last: P2[] = line
  for (let k = 0; k + 1 < loops.length; k++) { for (const [d, off] of [loops[k], loops[k + 1]]) { last = line.map((p, i) => [p[0] + inn[i][0] * d, p[1] + inn[i][1] * d]); ring(last, off) } join(r); r += 2 }
  if (fill) { const [d, off] = loops[loops.length - 1], edge = line.map((p, i): P2 => [p[0] + inn[i][0] * d, p[1] + inn[i][1] * d]), steps = 9; for (let k = 0; k <= steps; k++) ring(edge.map((p): P2 => [mid[0] + (p[0] - mid[0]) * (1 - (k / steps) * 0.999), mid[1] + (p[1] - mid[1]) * (1 - (k / steps) * 0.999)]), off); for (let k = 0; k < steps; k++) join(r + k) }
  return finish(pos, uv, tris, (i) => up[i])
}

/** a skin from rows of points, leaving out the squares where open() is true */
export function skin(cols: number, rows: number, at: (i: number, j: number) => THREE.Vector3, open: (i: number, j: number) => boolean, core: (p: THREE.Vector3) => THREE.Vector3) {
  const pos: number[] = [], uv: number[] = [], tris: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const p = at(i, j); pos.push(p.x, p.y, p.z); uv.push(i / cols, j / rows) }
  const c = cols + 1
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (open(i, j)) continue; const a = j * c + i, k = [a, a + 1, a + c, a + c + 1], y = k.map((q) => pos[q * 3 + 1]); if (Math.abs(y[2] - y[0]) + Math.abs(y[3] - y[1]) < 1e-5 && j < rows / 2) continue; tris.push(a, a + 1, a + c, a + 1, a + c + 1, a + c) }
  return finish(pos, uv, tris, (i) => { const p = new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); return p.clone().sub(core(p)) })
}
