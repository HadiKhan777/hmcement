// The delivery truck: a painted Pakistani lorry with its own crane. It faces +x and stands on y = 0.
import * as THREE from 'three'
import { drawn } from './kit'
import { Model, chrome, lamp, matt, paint, roundRect } from './model'

type P3 = [number, number, number]
type Ctx = CanvasRenderingContext2D
const RED = '#a81d18', YEL = '#f0a818', GRN = '#0b5b43', BLU = '#1b4a8c', INK = '#1a0f0c', PINK = '#d8436b'

// ---- truck art
function petal(c: Ctx, x: number, y: number, a: number, len: number, wide: number, dark: string, light: string) {
  c.save(); c.translate(x, y); c.rotate(a)
  const g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, dark); g.addColorStop(1, light)
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(len * 0.3, -wide, len * 0.9, -wide * 0.9, len, 0); c.bezierCurveTo(len * 0.9, wide * 0.9, len * 0.3, wide, 0, 0); c.fill()
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1.2, len * 0.035); c.lineCap = 'round'
  for (const k of [-0.38, 0, 0.38]) { c.beginPath(); c.moveTo(len * 0.45, wide * k * 0.8); c.quadraticCurveTo(len * 0.7, wide * k, len * 0.88, wide * k * 0.45); c.stroke() }
  c.restore()
}
function flower(c: Ctx, x: number, y: number, r: number, dark: string, light: string, heart = YEL) {
  for (let i = 0; i < 6; i++) petal(c, x, y, i * 1.047 + 0.5, r * 1.75, r * 0.34, '#063d2c', '#2f9a5e')
  for (const [n, k, o] of [[10, 1.25, 0], [8, 0.95, 0.35], [6, 0.62, 0.1]]) for (let i = 0; i < n; i++) petal(c, x, y, (i / n) * 6.283 + o, r * k, r * 0.27, dark, light)
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, r * 0.2, 0, 7); c.fill(); c.fillStyle = heart; c.beginPath(); c.arc(x, y, r * 0.15, 0, 7); c.fill()
  c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + Math.cos(i * 0.7) * r * 0.27, y + Math.sin(i * 0.7) * r * 0.27, r * 0.03, 0, 7); c.fill() }
}
function view(c: Ctx, x: number, y: number, w: number, h: number) {
  c.save(); c.beginPath(); c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); c.clip()
  const L = x - w / 2, T = y - h / 2, s = c.createLinearGradient(0, T, 0, T + h * 0.6); s.addColorStop(0, '#2b6fc2'); s.addColorStop(1, '#ffd9a0'); c.fillStyle = s; c.fillRect(L, T, w, h)
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x + w * 0.2, T + h * 0.36, h * 0.09, 0, 7); c.fill()
  for (const [k, top, col] of [[0, 0.24, '#5a6fa8'], [0.25, 0.34, '#3f5590'], [-0.28, 0.32, '#4a5f9b']] as const) {
    const px = x + w * k, py = T + h * top; c.fillStyle = col; c.beginPath(); c.moveTo(px - w * 0.34, T + h * 0.64); c.lineTo(px, py); c.lineTo(px + w * 0.34, T + h * 0.64); c.fill()
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + w * 0.09, py + h * 0.11); c.lineTo(px + w * 0.03, py + h * 0.085); c.lineTo(px - w * 0.03, py + h * 0.12); c.lineTo(px - w * 0.09, py + h * 0.1); c.fill()
  }
  const l = c.createLinearGradient(0, T + h * 0.62, 0, T + h); l.addColorStop(0, '#9fd0e8'); l.addColorStop(1, '#17619a'); c.fillStyle = l; c.fillRect(L, T + h * 0.62, w, h * 0.4)
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { const yy = T + h * (0.67 + i * 0.03), ww = w * (0.1 + ((i * 37) % 20) / 90), xx = x + Math.sin(i * 2.3) * w * 0.25; c.beginPath(); c.moveTo(xx - ww, yy); c.lineTo(xx + ww, yy); c.stroke() }
  c.fillStyle = '#0c4a2f'; for (let i = 0; i < 9; i++) { const xx = L + w * (0.04 + i * 0.036), hh = h * (0.2 + ((i * 13) % 7) / 60); c.beginPath(); c.moveTo(xx - w * 0.026, T + h * 0.7); c.lineTo(xx, T + h * 0.7 - hh); c.lineTo(xx + w * 0.026, T + h * 0.7); c.fill() }
  c.restore(); c.strokeStyle = YEL; c.lineWidth = h * 0.045; c.beginPath(); c.ellipse(x, y, w / 2, h / 2, 0, 0, 7); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = h * 0.012; c.setLineDash([2, h * 0.04]); c.lineCap = 'round'; c.beginPath(); c.ellipse(x, y, w / 2 + h * 0.045, h / 2 + h * 0.045, 0, 0, 7); c.stroke(); c.setLineDash([])
}
function border(c: Ctx, w: number, h: number, t: number) {
  c.fillStyle = INK; c.fillRect(0, 0, w, t * 1.5); c.fillRect(0, h - t * 1.5, w, t * 1.5)
  const n = Math.round(w / (t * 1.5)), s = w / n
  for (const y of [t * 0.75, h - t * 0.75]) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * s; c.fillStyle = [YEL, PINK, '#fff', '#2f9a5e'][i % 4]; c.beginPath(); c.moveTo(x - s * 0.42, y); c.quadraticCurveTo(x, y - t * 0.95, x + s * 0.42, y); c.quadraticCurveTo(x, y + t * 0.95, x - s * 0.42, y); c.fill()
    c.fillStyle = INK; c.beginPath(); c.arc(x, y, t * 0.14, 0, 7); c.fill()
  }
}
function ground(c: Ctx, w: number, h: number, a: string, b: string) { const g = c.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h) }
const sideArt = () => drawn(2560, 512, (c, w, h) => {
  const b = w / 5
  for (let i = 0; i < 5; i++) {
    c.save(); c.translate(i * b, 0); c.beginPath(); c.rect(0, 0, b, h); c.clip()
    if (i === 2) {
      ground(c, b, h, '#0f7355', '#07402f')
      for (const [x, y] of [[62, 128], [b - 62, 128], [62, h - 128], [b - 62, h - 128]]) flower(c, x, y, 34, RED, '#ff8f6a')
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 172px "Bricolage Grotesque", system-ui, sans-serif'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 26; c.strokeText('H&M', b / 2, h / 2 - 14); c.strokeStyle = YEL; c.lineWidth = 12; c.strokeText('H&M', b / 2, h / 2 - 14); c.fillStyle = '#fff'; c.fillText('H&M', b / 2, h / 2 - 14)
      c.fillStyle = YEL; c.font = '700 44px "Bricolage Grotesque", system-ui, sans-serif'; c.fillText('CEMENT', b / 2, h / 2 + 96)
    } else if (i % 2) { ground(c, b, h, '#c2261d', '#6e100d'); view(c, b / 2, h / 2, b * 0.76, h * 0.56); for (const [x, y] of [[54, 112], [b - 54, 112], [54, h - 112], [b - 54, h - 112]]) flower(c, x, y, 26, BLU, '#a9d2ff') }
    else { ground(c, b, h, i ? '#c2261d' : '#1f5aa6', i ? '#6e100d' : '#0b2a5c'); flower(c, b / 2, h / 2, 96, i ? YEL : RED, i ? '#fff2b8' : '#ff9d8a', i ? RED : YEL); for (const [x, y] of [[84, 124], [b - 84, 124], [84, h - 124], [b - 84, h - 124]]) flower(c, x, y, 38, PINK, '#ffd3df') }
    c.restore()
  }
  border(c, w, h, 34)
})
const crestArt = () => drawn(1024, 512, (c, w, h) => {
  ground(c, w, h, '#c2261d', '#6e100d'); view(c, w / 2, h * 0.52, w * 0.34, h * 0.5)
  for (const [x, y, r] of [[w * 0.18, h * 0.55, 74], [w * 0.82, h * 0.55, 74], [w * 0.3, h * 0.86, 34], [w * 0.7, h * 0.86, 34], [w * 0.5, h * 0.14, 40]]) flower(c, x, y, r, r > 60 ? YEL : BLU, r > 60 ? '#fff2b8' : '#a9d2ff', RED)
  c.strokeStyle = YEL; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20)
})
const doorArt = () => drawn(512, 512, (c, w, h) => { ground(c, w, h, '#0f7355', '#07402f'); flower(c, w / 2, h / 2, 104, RED, '#ff8f6a'); c.strokeStyle = YEL; c.lineWidth = 16; c.strokeRect(20, 20, w - 40, h - 40); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(40, 40, w - 80, h - 80) })

export const WHEELS = [-2.55, -1.35, 3.0], R = 0.52, BED = 1.3, DROP = [[-2.2, 0], [0.15, 0]]
const B1 = 3.55, B2 = 3.75, POST: P3 = [1.62, 2.55, 0]

export function createTruck() {
  const group = new THREE.Group(), body = new THREE.Group(), under = new Model(), m = new Model(); group.add(body)
  const red = paint(RED), green = paint(GRN), yellow = paint(YEL), blue = paint(BLU), black = matt('#191716', 0.65), rubber = matt('#1b1a19', 0.92), steel = matt('#4a4846', 0.5, 0.6), shiny = chrome(), wood = matt('#6d4a2c', 0.85), glass = new THREE.MeshPhysicalMaterial({ color: '#0f181d', roughness: 0.05, metalness: 0.2, clearcoat: 1 }), mirror = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.05, metalness: 1 })
  const head = lamp('#fff0cf', 1.8), stop = lamp('#ff2a18', 0.2), amber = lamp('#ff9a1f', 0.4)
  const art = (map: THREE.Texture) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.2 }), sideMap = art(sideArt()), crest = art(crestArt()), door = art(doorArt())

  // ---- chassis
  for (const z of [-0.42, 0.42]) { under.box(black, [0.15, 0.86, z], [7.5, 0.2, 0.08], 0.01); for (const x of WHEELS) for (let k = 0; k < 4; k++) under.box(steel, [x, 0.6 + k * 0.035, z * 1.45], [1.15 - k * 0.2, 0.028, 0.09], 0.008) }
  for (const x of WHEELS) { under.rod(steel, [x, R, -0.95], [x, R, 0.95], 0.06); if (x < 0) under.turned(steel, [x, R, 0], [[0, -0.2], [0.16, -0.14], [0.2, 0], [0.16, 0.14], [0, 0.2]], [Math.PI / 2, 0, 0]) }
  under.rod(steel, [-1.35, R + 0.04, 0], [2.4, 0.8, 0], 0.045); under.rod(shiny, [1.0, 0.72, 0.86], [2.0, 0.72, 0.86], 0.27, 0.27, 28)
  for (const x of [1.2, 1.8]) under.box(steel, [x, 0.72, 0.86], [0.05, 0.57, 0.57], 0.01)
  under.box(black, [0.35, 0.72, 0.84], [0.85, 0.42, 0.42], 0.03); under.box(yellow, [0.35, 0.72, 1.06], [0.7, 0.3, 0.02], 0.008)
  for (const z of [-1.05, 1.05]) { under.box(rubber, [-3.35, 0.72, z], [0.025, 0.62, 0.5], 0.008); under.put(new THREE.CircleGeometry(0.17, 24), yellow, [-3.365, 0.72, z], [0, -Math.PI / 2, 0]); under.box(rubber, [2.25, 0.68, z], [0.025, 0.5, 0.42], 0.008) }
  under.box(steel, [-3.55, 0.78, 0], [0.12, 0.16, 2.3], 0.02); for (const z of [-0.95, 0.95]) under.box(stop, [-3.62, 0.8, z], [0.03, 0.1, 0.26], 0.01).box(amber, [-3.62, 0.8, z * 0.74], [0.03, 0.1, 0.12], 0.01)
  under.build(group)

  // ---- load bed: posts, painted panels, carved rails
  const len = 4.78, mid = -1.02, hi = 1.16
  m.box(wood, [mid, BED - 0.06, 0], [len, 0.1, 2.36], 0.01); for (let i = 0; i < 7; i++) m.box(steel, [mid - 2.2 + i * 0.73, BED - 0.16, 0], [0.08, 0.12, 2.3], 0.01)
  const plane = new THREE.PlaneGeometry(len - 0.08, hi - 0.1)
  for (const s of [-1, 1]) {
    const z = s * 1.2, y = BED + hi / 2 - 0.06
    m.box(red, [mid, y, z], [len, hi, 0.07], 0.01); m.put(plane, sideMap, [mid, y, z + s * 0.038], [0, s > 0 ? 0 : Math.PI, 0])
    for (let i = 0; i <= 5; i++) { m.box(yellow, [mid - len / 2 + (i * len) / 5, y + 0.03, z + s * 0.055], [0.085, hi + 0.12, 0.07], 0.02); for (let k = 0; k < 5; k++) m.put(new THREE.SphereGeometry(0.02, 12, 8), k % 2 ? mirror : blue, [mid - len / 2 + (i * len) / 5, y - 0.42 + k * 0.22, z + s * 0.092]) }
    m.box(yellow, [mid, BED - 0.06, z + s * 0.05], [len + 0.08, 0.09, 0.08], 0.02).box(green, [mid, BED + hi - 0.05, z + s * 0.03], [len + 0.08, 0.1, 0.12], 0.025)
    // scalloped skirt, and chains that hang from it
    const lace = new THREE.Shape(); lace.moveTo(-len / 2, 0); for (let i = 0; i < 24; i++) { const a = -len / 2 + (i * len) / 24; lace.quadraticCurveTo(a + len / 48, -0.24, a + len / 24, 0) } lace.lineTo(len / 2, 0.07); lace.lineTo(-len / 2, 0.07)
    m.cut(green, lace, 0.03, [mid, BED - 0.16, z + s * 0.06], undefined, 0.006)
    for (let i = 0; i < 24; i++) { const x = mid - len / 2 + ((i + 0.5) * len) / 24; m.rod(shiny, [x, BED - 0.26, z + s * 0.06], [x, BED - 0.42, z + s * 0.06], 0.006, 0.006, 5); m.turned(i % 2 ? yellow : shiny, [x, BED - 0.48, z + s * 0.06], [[0, 0.06], [0.018, 0.045], [0.034, 0], [0, 0]], undefined, 10) }
  }
  m.box(red, [mid - len / 2, BED + hi / 2 - 0.06, 0], [0.07, hi, 2.36], 0.01).put(new THREE.PlaneGeometry(2.24, hi - 0.1), crest, [mid - len / 2 - 0.04, BED + hi / 2 - 0.06, 0], [0, -Math.PI / 2, 0])
  m.box(red, [mid + len / 2, BED + 0.75, 0], [0.08, 1.6, 2.44], 0.02).box(yellow, [mid + len / 2, BED + 1.57, 0], [0.12, 0.09, 2.5], 0.03)

  // ---- cab: a side outline with a rounded nose and wheel arch, given its width
  const s = new THREE.Shape(), ax = 3.0, ar = 0.68
  s.moveTo(1.98, 0.98); s.lineTo(ax - ar, 0.98); s.absarc(ax, 0.6, Math.hypot(ar, 0.38), Math.PI - Math.atan2(0.38, ar), Math.atan2(0.38, ar), true); s.lineTo(3.98, 0.98)
  s.quadraticCurveTo(4.2, 1.0, 4.2, 1.25); s.lineTo(4.17, 1.85); s.quadraticCurveTo(4.14, 2.0, 4.08, 2.1); s.lineTo(3.88, 2.78); s.quadraticCurveTo(3.82, 2.98, 3.6, 2.98); s.lineTo(2.12, 2.98); s.quadraticCurveTo(1.98, 2.98, 1.98, 2.84)
  m.cut(green, s, 2.36, [0, 0, 0], undefined, 0.1)
  const arch = new THREE.Shape(); arch.absarc(0, 0, 0.8, 0.42, Math.PI - 0.42, false); arch.absarc(0, 0, 0.7, Math.PI - 0.42, 0.42, true)
  const tilt = Math.atan2(0.2, 0.68)
  for (const z of [-1, 1]) {
    m.cut(yellow, arch, 0.16, [ax, 0.6, z * 1.16], undefined, 0.025)
    m.cut(black, roundRect(1.02, 0.7, [0.05, 0.05, 0.2, 0.07]), 0.03, [2.72, 2.46, z * 1.175]).cut(glass, roundRect(0.94, 0.62, [0.04, 0.04, 0.17, 0.05]), 0.03, [2.72, 2.46, z * 1.182])
    m.box(black, [2.72, 2.46, z * 1.2], [0.03, 0.62, 0.01], 0)
    m.put(new THREE.PlaneGeometry(0.72, 0.62), door, [2.66, 1.76, z * 1.183], [0, z > 0 ? 0 : Math.PI, 0])
    for (const x of [2.18, 3.26]) m.box(black, [x, 1.92, z * 1.18], [0.012, 1.8 - (x > 3 ? 0.35 : 0), 0.006], 0)
    m.box(shiny, [2.34, 1.36, z * 1.2], [0.18, 0.035, 0.04], 0.012).box(steel, [2.35, 0.82, z * 1.05], [0.42, 0.05, 0.3], 0.015)
    m.tube(shiny, [[3.72, 2.62, z * 1.16], [3.98, 2.66, z * 1.42], [4.0, 2.3, z * 1.46], [3.86, 2.04, z * 1.18]], 0.014).box(black, [4.01, 2.42, z * 1.47], [0.05, 0.42, 0.22], 0.03).box(mirror, [3.98, 2.42, z * 1.47], [0.03, 0.36, 0.17], 0.01)
    m.turned(shiny, [4.19, 1.5, z * 0.86], [[0, -0.02], [0.17, -0.02], [0.185, 0.02], [0.17, 0.055], [0.14, 0.05]], [0, 0, -Math.PI / 2]).turned(head, [4.21, 1.5, z * 0.86], [[0.14, 0.02], [0.1, 0.055], [0, 0.07]], [0, 0, -Math.PI / 2])
    m.turned(amber, [4.2, 1.24, z * 0.92], [[0.06, 0], [0.05, 0.035], [0, 0.05]], [0, 0, -Math.PI / 2]).turned(head, [4.33, 0.86, z * 0.62], [[0.09, 0], [0.07, 0.04], [0, 0.055]], [0, 0, -Math.PI / 2])
  }
  const front: P3 = [0, Math.PI / 2, 0]
  m.cut(black, roundRect(2.02, 0.7, 0.12), 0.04, [4.0, 2.44, 0], [0, Math.PI / 2, 0], 0.012); m.box(black, [3.98, 2.44, 0], [0.05, 0.74, 2.1], 0.02, [0, 0, tilt])
  for (const z of [-0.5, 0.5]) m.box(glass, [4.0, 2.44, z], [0.05, 0.64, 0.95], 0.02, [0, 0, tilt]).rod(steel, [4.1, 2.13, z + 0.32], [4.04, 2.4, z - 0.12], 0.009)
  // grille, badge, bumper
  m.cut(shiny, roundRect(1.3, 0.56, 0.1), 0.05, [4.18, 1.52, 0], front); m.cut(black, roundRect(1.2, 0.46, 0.07), 0.05, [4.19, 1.52, 0], front); for (let i = 0; i < 6; i++) m.box(shiny, [4.215, 1.34 + i * 0.072, 0], [0.025, 0.022, 1.16], 0.008)
  m.turned(yellow, [4.21, 1.86, 0], [[0, -0.01], [0.1, -0.01], [0.1, 0.03], [0, 0.05]], [0, 0, -Math.PI / 2])
  m.box(shiny, [4.3, 0.88, 0], [0.16, 0.26, 2.5], 0.07); for (let i = 0; i < 9; i++) m.put(new THREE.SphereGeometry(0.035, 14, 10), i % 2 ? red : blue, [4.385, 0.9, -0.96 + i * 0.24])
  for (const z of [-1.18, 1.18]) m.rod(shiny, [4.28, 0.98, z], [4.28, 1.5, z], 0.013).put(new THREE.SphereGeometry(0.03, 12, 8), red, [4.28, 1.5, z])
  // sun visor and the carved crown over the cab
  m.box(red, [4.02, 2.94, 0], [0.34, 0.035, 2.3], 0.012, [0, 0, -0.35])
  const top = (w: number, h: number) => { const q = new THREE.Shape(); q.moveTo(-w * 0.94, 0); q.lineTo(-w, h * 0.55); q.quadraticCurveTo(-w * 1.02, h * 0.82, -w * 0.8, h * 0.66); q.quadraticCurveTo(-w * 0.62, h * 0.5, -w * 0.46, h * 0.74); q.quadraticCurveTo(-w * 0.26, h * 1.02, 0, h * 1.06); q.quadraticCurveTo(w * 0.26, h * 1.02, w * 0.46, h * 0.74); q.quadraticCurveTo(w * 0.62, h * 0.5, w * 0.8, h * 0.66); q.quadraticCurveTo(w * 1.02, h * 0.82, w, h * 0.55); q.lineTo(w * 0.94, 0); return q }
  for (const [w, h, mat, x] of [[1.36, 1.02, yellow, 3.74], [1.3, 0.95, blue, 3.77], [1.23, 0.88, red, 3.8]] as const) m.cut(mat, top(w, h), 0.05, [x, 2.98, 0], front, 0.012)
  const face = new THREE.ShapeGeometry(top(1.16, 0.81), 24), fp = face.attributes.position, uv = face.attributes.uv
  for (let i = 0; i < fp.count; i++) uv.setXY(i, fp.getX(i) / 2.36 + 0.5, fp.getY(i) / 0.88); m.put(face, crest, [3.833, 2.99, 0], front)
  for (let i = 0; i < 15; i++) { const u = -1 + i / 7, y = 2.98 + 0.93 * (0.62 + 0.36 * Math.cos(u * 3.0) * (Math.abs(u) < 0.6 ? 1 : 0.35)); m.put(new THREE.SphereGeometry(0.032, 14, 10), i % 2 ? mirror : yellow, [3.84, Math.min(y, 3.9), u * 1.2]) }
  m.box(green, [2.95, 3.0, 0], [1.6, 0.05, 2.2], 0.02); for (const z of [-1.05, 1.05]) { m.rod(shiny, [2.05, 3.14, z], [3.7, 3.14, z], 0.016); for (const x of [2.1, 2.65, 3.2]) m.rod(shiny, [x, 3.0, z], [x, 3.14, z], 0.012) }
  m.rod(shiny, [2.0, 1.1, -1.08], [2.0, 3.35, -1.08], 0.055, 0.055, 18)

  // ---- crane
  const lift = paint('#e8a010', 0.4), slew = new THREE.Group(), one = new THREE.Group(), two = new THREE.Group(), post = new Model()
  m.box(black, [1.62, 1.25, 0], [0.42, 0.5, 1.0], 0.04).rod(lift, [1.62, 1.4, 0], [1.62, 2.5, 0], 0.17, 0.14, 24); body.add(slew); slew.position.set(...POST); slew.add(one); one.add(two); two.position.x = B1
  post.box(lift, [0, 0, 0], [0.36, 0.34, 0.4], 0.05); post.build(slew)
  const a1 = new Model(); a1.box(lift, [B1 / 2, 0, 0], [B1 + 0.16, 0.24, 0.18], 0.03).rod(steel, [0, 0, -0.16], [0, 0, 0.16], 0.09).rod(steel, [B1, 0, -0.15], [B1, 0, 0.15], 0.08).rod(black, [0.35, -0.2, 0], [1.5, -0.18, 0], 0.07).rod(shiny, [1.5, -0.18, 0], [2.3, -0.12, 0], 0.04); a1.build(one)
  const a2 = new Model(); a2.box(lift, [B2 * 0.32, 0, 0], [B2 * 0.68, 0.19, 0.15], 0.025).box(steel, [B2 * 0.74, 0, 0], [B2 * 0.52, 0.13, 0.1], 0.015).rod(black, [0.2, 0.15, 0], [1.2, 0.14, 0], 0.05).turned(steel, [B2, 0, 0], [[0.05, -0.06], [0.1, -0.05], [0.06, 0], [0.1, 0.05], [0.05, 0.06]], [Math.PI / 2, 0, 0]); a2.build(two)
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), black), hookM = new Model(), hook = new THREE.Group(), ropes = new THREE.Group()
  hookM.box(red, [0, 0.05, 0], [0.13, 0.2, 0.1], 0.03).put(new THREE.TorusGeometry(0.06, 0.018, 8, 20, 4.6), steel, [0, -0.1, 0], [0, 0, 2.2]); hookM.build(hook); body.add(cable, hook, ropes)
  const rope = new Model(); for (const x of [-1, 1]) for (const z of [-0.6, 0.6]) rope.rod(black, [0, 0, 0], [x * 1.12, -0.72, z], 0.011, 0.011, 5).rod(black, [x * 1.12, -0.72, z], [x * 1.12, -1.4, z], 0.011, 0.011, 5); rope.build(ropes)
  m.build(body)

  // ---- wheels
  const wheel = new Model(), tread: [number, number][] = [[0.3, -0.13], [0.44, -0.15], [0.5, -0.125], [R, -0.1], [R, 0.1], [0.5, 0.125], [0.44, 0.15], [0.3, 0.13]]
  wheel.turned(rubber, [0, 0, 0], tread, [Math.PI / 2, 0, 0], 48); for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; for (const k of [-1, 1]) wheel.box(rubber, [Math.cos(a) * (R + 0.002), Math.sin(a) * (R + 0.002), k * 0.06], [0.03, 0.045, 0.1], 0, [0, k * 0.35, a]) }
  wheel.turned(yellow, [0, 0, 0], [[0.31, -0.13], [0.29, -0.03], [0.12, 0.02], [0.12, 0.09], [0, 0.1]], [Math.PI / 2, 0, 0]).turned(red, [0, 0, 0], [[0.315, 0.1], [0.3, 0.135], [0.275, 0.1]], [Math.PI / 2, 0, 0]).turned(yellow, [0, 0, 0], [[0.31, 0.12], [0.28, 0.05], [0.12, 0.05], [0.11, 0.13], [0.05, 0.16], [0, 0.165]], [Math.PI / 2, 0, 0])
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; wheel.rod(shiny, [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.05], [Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.09], 0.018, 0.018, 6).put(new THREE.CircleGeometry(0.035, 14), black, [Math.cos(a + 0.39) * 0.225, Math.sin(a + 0.39) * 0.225, 0.063]) }
  const one4 = wheel.build(), wheels: THREE.Object3D[] = []
  for (const x of WHEELS) for (const z of [-1, 1]) { const w = new THREE.Group(), spin = one4.clone(); w.add(spin); w.position.set(x, R, z * 1.0); if (z < 0) w.rotation.y = Math.PI; group.add(w); wheels.push(spin) }

  // Two joints reach the hook point; a third angle turns the whole crane.
  const reach = (x: number, y: number, z: number, load: boolean, roll: number) => {
    const dx = x - POST[0], dz = z, up = y + 0.62 - POST[1], flat = Math.max(0.35, Math.hypot(dx, dz)), d = Math.min(B1 + B2 - 0.02, Math.hypot(flat, up)), base = Math.atan2(up, flat)
    const a = Math.acos(THREE.MathUtils.clamp((B1 * B1 + d * d - B2 * B2) / (2 * B1 * d), -1, 1)), b = Math.acos(THREE.MathUtils.clamp((B1 * B1 + B2 * B2 - d * d) / (2 * B1 * B2), -1, 1))
    slew.rotation.y = Math.atan2(-dz, dx); one.rotation.z = base + a; two.rotation.z = b - Math.PI
    cable.position.set(x, y + 0.36, z); cable.scale.y = 0.52; hook.position.set(x, y, z); ropes.visible = load; ropes.position.set(x, y - 0.1, z); ropes.rotation.y = roll
  }
  let was = 0, speed = 0, dip = 0, fall = 0
  return {
    group, reach,
    /** Rolls to x. The body leans on its springs from the real change in speed, so it settles after it stops. */
    drive(x: number, dt: number, calm: boolean) {
      group.position.x = x; const v = THREE.MathUtils.clamp((x - was) / Math.max(dt, 0.004), -30, 30); was = x
      const push = THREE.MathUtils.clamp((v - speed) / Math.max(dt, 0.004), -14, 14); speed += (v - speed) * Math.min(1, dt * 10)
      fall += (-dip * 60 - fall * 5 + push * 0.055) * dt; dip += fall * dt; dip = THREE.MathUtils.clamp(dip, -0.03, 0.03)
      if (calm) dip = 0
      body.rotation.z = dip; body.position.y = calm ? 0 : Math.sin(x * 2.3) * Math.min(1, Math.abs(speed) / 6) * 0.014; body.rotation.x = calm ? 0 : Math.sin(x * 1.3) * Math.min(1, Math.abs(speed) / 6) * 0.006
      wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? -1 : 1) * (x / R) }); stop.emissiveIntensity = push < -1 ? 3 : 0.25
      return speed
    },
  }
}
