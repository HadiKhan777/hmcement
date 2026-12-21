// The delivery truck: a ten-wheel lorry with the low painted "cement body" used in Pakistan, loaded with bags. It faces +x and stands on y = 0.
import * as THREE from 'three'
import { NOISE, drawn } from './kit'
import { Model, chrome, lamp, matt, paint, roundRect } from './model'
import { P2, Surface, inside, outline, patch, skin } from './shell'

type P3 = [number, number, number]
type Ctx = CanvasRenderingContext2D
const RED = '#a81d18', YEL = '#f0a818', TEAL = '#0f6f68', BLU = '#1b4a8c', INK = '#1a0f0c', PINK = '#d8436b'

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
function ground(c: Ctx, w: number, h: number, a: string, b: string) { const g = c.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h) }
/** a partridge, the bird painters here love */
function bird(c: Ctx, x: number, y: number, s: number, flip = 1) {
  c.save(); c.translate(x, y); c.scale(s * flip, s)
  for (let i = 0; i < 7; i++) petal(c, -34, 6, Math.PI + 0.35 - i * 0.16, 74 - i * 3, 9, i % 2 ? '#0b2a5c' : '#7d1410', i % 2 ? '#5fa8e8' : YEL)
  let g = c.createRadialGradient(-4, -10, 4, 0, 0, 52); g.addColorStop(0, '#ffe9c0'); g.addColorStop(0.55, '#d98a3a'); g.addColorStop(1, '#6e2a14'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 46, 32, -0.18, 0, 7); c.fill()
  for (let i = 0; i < 5; i++) petal(c, 8, -2 + i * 2, Math.PI - 0.15 - i * 0.12, 48 - i * 5, 8, '#1b4a8c', '#a9d2ff')
  c.fillStyle = '#d98a3a'; c.beginPath(); c.moveTo(24, -14); c.quadraticCurveTo(40, -34, 38, -52); c.lineTo(58, -48); c.quadraticCurveTo(56, -16, 38, 8); c.fill()
  g = c.createRadialGradient(46, -58, 2, 48, -54, 18); g.addColorStop(0, '#fff'); g.addColorStop(1, '#b8bfcc'); c.fillStyle = g; c.beginPath(); c.arc(48, -54, 16, 0, 7); c.fill()
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(33, -56); c.quadraticCurveTo(48, -62, 62, -54); c.quadraticCurveTo(60, -38, 46, -34); c.stroke()
  c.fillStyle = RED; c.beginPath(); c.moveTo(62, -57); c.lineTo(78, -50); c.lineTo(62, -48); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(51, -57, 3.4, 0, 7); c.fill()
  c.strokeStyle = RED; c.lineWidth = 4; for (const k of [-6, 10]) { c.beginPath(); c.moveTo(k, 28); c.lineTo(k + 2, 48); c.lineTo(k + 14, 50); c.stroke() }
  c.restore()
}
/** rows of small cut shapes, the way reflective tape is laid */
function tape(c: Ctx, x: number, y: number, w: number, h: number, kind: number, cols: string[], back = INK) {
  c.fillStyle = back; c.fillRect(x, y, w, h); const n = Math.max(2, Math.round(w / (h * (kind === 1 ? 0.72 : 1)))), s = w / n
  for (let i = 0; i < n; i++) {
    const a = x + i * s, m = a + s / 2, k = y + h / 2; c.fillStyle = cols[i % cols.length]
    if (kind === 0) for (const [r, col] of [[0.4, cols[i % cols.length]], [0.27, '#fff'], [0.18, cols[(i + 1) % cols.length]], [0.07, INK]] as const) { c.fillStyle = col; c.beginPath(); c.arc(m, k, h * r, 0, 7); c.fill() }
    if (kind === 1) { c.beginPath(); c.moveTo(a, y + h); c.lineTo(m, y + h * 0.08); c.lineTo(a + s, y + h); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(m - s * 0.16, y + h); c.lineTo(m, y + h * 0.5); c.lineTo(m + s * 0.16, y + h); c.fill() }
    if (kind === 2) { c.beginPath(); c.moveTo(a + 1, k); c.lineTo(m, y + h * 0.06); c.lineTo(a + s - 1, k); c.lineTo(m, y + h * 0.94); c.fill(); c.fillStyle = back; c.beginPath(); c.moveTo(a + s * 0.27, k); c.lineTo(m, y + h * 0.28); c.lineTo(a + s * 0.73, k); c.lineTo(m, y + h * 0.72); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(m, k, h * 0.08, 0, 7); c.fill() }
    if (kind === 3) petal(c, m, y + h * 0.95, -Math.PI / 2, h * 0.86, s * 0.36, cols[i % cols.length], '#fff')
  }
  c.strokeStyle = '#f7f0df'; c.lineWidth = Math.max(1.5, h * 0.045); c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.moveTo(x, y + h); c.lineTo(x + w, y + h); c.stroke()
}
/** a pointed arch with something painted in it */
function niche(c: Ctx, x: number, y: number, w: number, h: number, back: string, inner: () => void) {
  const line = (k: number) => { const a = (w / 2) * k, b = (h / 2) * k; c.beginPath(); c.moveTo(x - a, y + b); c.lineTo(x - a, y - b * 0.1); c.bezierCurveTo(x - a, y - b * 0.55, x - a * 0.62, y - b * 0.5, x - a * 0.5, y - b * 0.72); c.quadraticCurveTo(x - a * 0.2, y - b * 0.74, x, y - b); c.quadraticCurveTo(x + a * 0.2, y - b * 0.74, x + a * 0.5, y - b * 0.72); c.bezierCurveTo(x + a * 0.62, y - b * 0.5, x + a, y - b * 0.55, x + a, y - b * 0.1); c.lineTo(x + a, y + b); c.closePath() }
  for (const [k, col] of [[1, YEL], [0.94, INK], [0.91, '#fff']] as const) { c.fillStyle = col; line(k); c.fill() }
  c.save(); c.fillStyle = back; line(0.87); c.fill(); c.clip(); inner(); c.restore()
}
const FONT = '"Bricolage Grotesque", system-ui, sans-serif'
const word = (c: Ctx, t: string, x: number, y: number, px: number, fill = '#fff', edge = YEL) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${px}px ${FONT}`; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = px * 0.17; c.strokeText(t, x, y); c.strokeStyle = edge; c.lineWidth = px * 0.08; c.strokeText(t, x, y); c.fillStyle = fill; c.fillText(t, x, y) }
const reeds = (c: Ctx, x: number, y: number, n: number, tall: number) => { for (let q = 0; q < n; q++) petal(c, x + (q - n / 2) * 8, y, -Math.PI / 2 + Math.sin(q * 2) * 0.35, tall, tall * 0.09, '#0c4a2f', '#7ac04c') }
const HOT = [YEL, PINK, '#2f9a5e', '#e8742a'], COOL = ['#e8742a', '#3f8fd6', YEL, PINK], NIGHT = '#0d2f3a', WINE = '#5c0f0c'

// Side of the body: 6.75 m by 1.15 m
const sideArt = (k: number) => drawn(4096 * k, 698 * k, (c) => {
  c.scale(k, k); const w = 4096, h = 698, n = 9, b = w / n, y = 172, g = 270, mid = y + g / 2
  c.fillStyle = TEAL; c.fillRect(0, 0, w, h)
  tape(c, 0, 0, w, 24, 2, ['#fff', YEL]); tape(c, 0, 24, w, 104, 0, [BLU, RED, '#2f9a5e', '#e8742a'], NIGHT); tape(c, 0, 128, w, 44, 1, HOT)
  for (let i = 0; i < n; i++) {
    const x = i * b, m = x + b / 2; c.save(); c.beginPath(); c.rect(x, y, b, g); c.clip()
    c.translate(x, y); ground(c, b, g, ['#c2261d', '#138a80', '#e26a1c', '#1f5aa6'][i % 4], ['#6e100d', '#07443f', '#8a2f0a', '#0b2a5c'][i % 4]); c.translate(-x, -y)
    for (const [fx, fy] of [[42, 42], [b - 42, 42], [42, g - 42], [b - 42, g - 42]]) flower(c, x + fx, y + fy, 24, i % 2 ? RED : BLU, i % 2 ? '#ff9d8a' : '#a9d2ff')
    if (i === 4) { word(c, 'H&M', m, mid - 24, 150); c.fillStyle = YEL; c.font = `700 46px ${FONT}`; c.fillText('CEMENT', m, mid + 78) }
    else if (i % 4 === 0) view(c, m, mid, b * 0.7, g * 0.72)
    else if (i % 4 === 2) niche(c, m, mid, b * 0.62, g * 0.86, '#0d4a6e', () => { reeds(c, m, mid + 118, 26, 40); bird(c, m - 8, mid + 34, 1.25, i > 4 ? -1 : 1) })
    else { flower(c, m, mid, 76, i % 4 === 1 ? YEL : PINK, i % 4 === 1 ? '#fff2b8' : '#ffd3df', RED); for (const s of [-1, 1]) for (let q = 0; q < 3; q++) petal(c, m + s * 92, mid, (s > 0 ? 0 : Math.PI) + (q - 1) * 0.6, 58, 13, '#063d2c', '#5fc27e') }
    c.restore(); c.fillStyle = YEL; c.fillRect(x - 5, y, 10, g); c.fillStyle = INK; c.fillRect(x - 1.5, y, 3, g)
  }
  tape(c, 0, 442, w, 46, 1, COOL); tape(c, 0, 488, w, 84, 2, [PINK, '#3f8fd6', YEL, '#fff'], WINE); tape(c, 0, 572, w, 40, 0, [YEL, '#fff'], TEAL); tape(c, 0, 612, w, 86, 3, [RED, BLU, '#2f9a5e', '#e8742a'], NIGHT)
})
// Tailgate: 2.44 m by 1.33 m
const tailArt = () => drawn(1536, 836, (c, w, h) => {
  c.fillStyle = '#8f1712'; c.fillRect(0, 0, w, h); tape(c, 0, 0, w, 70, 0, [BLU, '#2f9a5e', '#e8742a'], NIGHT); tape(c, 0, 70, w, 40, 1, HOT)
  for (const s of [-1, 1]) { const m = w / 2 + s * 540; niche(c, m, 312, 330, 372, '#0d4a6e', () => { reeds(c, m, 498, 40, 70); bird(c, m, 356, 1.9, -s) }); flower(c, w / 2 + s * 318, 205, 52, YEL, '#fff2b8', RED); flower(c, w / 2 + s * 318, 415, 52, PINK, '#ffd3df') }
  view(c, w / 2, 310, 470, 330); tape(c, 0, 508, w, 46, 1, COOL); c.fillStyle = TEAL; c.fillRect(0, 554, w, 150); word(c, 'H&M CEMENT', w / 2, 632, 116); for (const s of [-1, 1]) flower(c, w / 2 + s * 640, 630, 56, RED, '#ff9d8a')
  tape(c, 0, 704, w, 40, 2, ['#fff', YEL, PINK], WINE); tape(c, 0, 744, w, 92, 3, [RED, BLU, '#2f9a5e', '#e8742a'], NIGHT)
})
// Crown, headboard wings and the front board
const crownArt = () => drawn(1536, 512, (c, w, h) => {
  ground(c, w, h, '#c2261d', '#7a120e'); tape(c, 0, h - 70, w, 70, 0, [BLU, '#2f9a5e', '#e8742a'], NIGHT)
  for (let i = 0; i < 7; i++) { const x = (w * (i + 0.5)) / 7; niche(c, x, 252, 190, 340, i % 2 ? '#0d6e66' : '#1f5aa6', () => { if (i === 3) view(c, x, 285, 170, 220); else flower(c, x, 290, 54, i % 2 ? YEL : PINK, i % 2 ? '#fff2b8' : '#ffd3df', RED) }) }
  tape(c, 0, 0, w, 60, 1, HOT)
})
const wingArt = () => drawn(512, 1024, (c, w, h) => { ground(c, w, h, '#138a80', '#07443f'); for (let i = 0; i < 9; i++) petal(c, w * 0.64, h * 0.72, i * 0.7, 190, 34, '#063d2c', '#7ac04c'); flower(c, w * 0.64, h * 0.72, 112, RED, '#ff8fa0', YEL); flower(c, w * 0.76, h * 0.42, 72, YEL, '#fff2b8', RED); flower(c, w * 0.84, h * 0.22, 42, PINK, '#ffd3df'); tape(c, 0, h - 54, w, 54, 1, HOT) })
const boardArt = () => drawn(1536, 144, (c, w) => { tape(c, 0, 0, w, 34, 1, HOT); tape(c, 0, 34, w, 74, 0, [BLU, RED, '#2f9a5e'], '#e8742a'); tape(c, 0, 108, w, 36, 2, ['#fff', YEL, PINK], WINE) })
const tyreArt = () => drawn(1024, 1024, (c, w) => {
  c.fillStyle = '#1d1b19'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = '#34312c'; for (const r of [352, 364, 470, 480]) { c.lineWidth = 4; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke() }
  c.fillStyle = '#c9c2b2'; c.font = '700 60px system-ui, sans-serif'; c.textAlign = 'center'; for (const [t, a] of [['LAHORE RADIAL', 0], ['11.00 R20', Math.PI]] as const) [...t].forEach((l, i) => { c.save(); c.rotate(a + (i - t.length / 2) * 0.125); c.fillText(l, 0, -394); c.restore() })
})
const plate = () => drawn(512, 128, (c, w, h) => { c.fillStyle = '#e9c11d'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 84px system-ui, sans-serif'; c.fillText('H&M 50', w / 2, h / 2 + 4) })

// ---- sizes, in metres. Ten wheels, 9.6 m long, sides low enough to lift bags over.
export const BED = 1.3, TAIL = -5.0, OFF = 72, LAYERS = 10
const R = 0.52, COLS = 14, AX = 3.2, REAR = [-3.45, -2.1], HEAD = 1.75, SIDE = 1.95, LOW = 0.8, Z = 1.22
/** Where a bag lies on the load. The first OFF of them are for this customer and come off the back, top layer first. */
export function slot(i: number): { at: P3; turn: number } {
  let col, row, layer
  if (i < OFF) { layer = LAYERS - 1 - Math.floor(i / 9); col = Math.floor((i % 9) / 3); row = i % 3 }
  else {
    let k = i - OFF; const under = 9 * (LAYERS - OFF / 9), wide = (COLS - 3) * 3
    if (k < under) { layer = Math.floor(k / 9); col = Math.floor((k % 9) / 3); row = k % 3 } else { k -= under; layer = Math.floor(k / wide); col = 3 + Math.floor((k % wide) / 3); row = k % 3 }
  }
  const j = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1) * 0.5
  return { at: [TAIL + 0.34 + col * 0.462 + (layer % 2) * 0.07 + j(1) * 0.05, BED + 0.09 + layer * 0.15, (row - 1) * 0.765 + j(2) * 0.05], turn: Math.PI / 2 + j(3) * 0.13 }
}

/** road dust: thicker near the wheels, with streaks */
function dusty<T extends THREE.MeshStandardMaterial>(m: T, much = 1): T {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDp = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDp;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>
      float dp = (smoothstep(1.55, .3, vDp.y) * .5 * (.3 + fbm(vDp * vec3(3.1, 7., 3.1))) + .12 * smoothstep(.45, .8, n3(vDp * vec3(9., 1.6, 9.))) + .03) * ${much.toFixed(2)};
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .32, .22), clamp(dp, 0., .8));`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .95, clamp(dp * 1.5, 0., 1.));')
  }
  m.customProgramCacheKey = () => 'dusty' + much
  return m
}
/** the same flat shape facing the other way */
function flip(g: THREE.BufferGeometry) { const c = g.clone(), i = Array.from(c.index!.array); c.setIndex(i.reverse()); return c }

export function createTruck(sack: THREE.BufferGeometry, paper: THREE.Material, small: boolean) {
  const group = new THREE.Group(), body = new THREE.Group(), under = new Model(), m = new Model(); group.add(body)
  const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o)
  const orange = dusty(paint('#e2560f', 0.3), 0.8), red = dusty(paint(RED)), teal = dusty(paint(TEAL)), yellow = dusty(paint(YEL)), white = dusty(paint('#efe9da')), black = dusty(matt('#191716', 0.6)), trim = matt('#151413', 0.5), rubber = matt('#1d1b19', 0.92), steel = dusty(matt('#55524e', 0.5, 0.6), 1.3), shiny = dusty(chrome(), 0.35), wood = matt('#6d4a2c', 0.85)
  const cloth = new THREE.MeshStandardMaterial({ color: '#121110', roughness: 0.95, side: THREE.DoubleSide }), pale = new THREE.MeshStandardMaterial({ color: '#e8e2d2', roughness: 0.95, side: THREE.DoubleSide }), glass = phys({ color: '#16242a', roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.42, side: THREE.DoubleSide }), mirror = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.04, metalness: 1 })
  const gem = ['#c01522', '#1546b0', '#e8a010'].map((color) => phys({ color, roughness: 0.08, clearcoat: 1 })), head = lamp('#fff3da', 0.9), stop = lamp('#ff2a18', 0.2), amber = phys({ color: '#f07c10', roughness: 0.12, clearcoat: 1, emissive: '#d85a00', emissiveIntensity: 0.25 }), lens = phys({ color: '#dfe6e8', roughness: 0.05, metalness: 0.3, clearcoat: 1, transparent: true, opacity: 0.4 })
  const art = (map: THREE.Texture) => dusty(phys({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22 }), 0.75)
  const sideMap = art(sideArt(small ? 0.5 : 1)), tail = art(tailArt()), crown = art(crownArt()), wing = art(wingArt()), board = art(boardArt())
  const ball = (r: number) => new THREE.SphereGeometry(r, 14, 10), AXLES = [AX, ...REAR], FWD: P3 = [0, Math.PI / 2, 0], AFT: P3 = [0, -Math.PI / 2, 0], LIE: P3 = [Math.PI / 2, 0, 0], OUT: P3 = [0, 0, -Math.PI / 2]

  // ---- chassis
  for (const z of [-0.42, 0.42]) {
    under.box(black, [-0.35, 0.93, z], [9.0, 0.24, 0.08], 0.01); for (let i = 0; i < 26; i++) under.put(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 6), steel, [-4.6 + i * 0.33, 0.93 + (i % 2 ? 0.06 : -0.06), z * 1.12], LIE)
    for (const x of [AX, -2.78]) for (let k = 0; k < 7; k++) under.box(steel, [x, 0.62 + k * 0.026, z * 1.38], [1.5 - k * 0.19, 0.02, 0.09], 0.006)
    for (const x of [AX - 0.7, AX + 0.7]) under.box(steel, [x, 0.76, z * 1.38], [0.07, 0.2, 0.1], 0.02)
  }
  for (let i = 0; i < 9; i++) under.box(black, [-4.4 + i * 1.05, 0.93, 0], [0.1, 0.18, 0.84], 0.01)
  for (const x of AXLES) under.rod(steel, [x, R, -0.95], [x, R, 0.95], x > 0 ? 0.055 : 0.075, undefined, 14)
  for (const x of REAR) under.turned(steel, [x, R, 0], [[0, -0.24], [0.13, -0.2], [0.22, -0.08], [0.24, 0], [0.22, 0.08], [0.13, 0.2], [0, 0.24]], LIE)
  under.rod(steel, [-1.85, R + 0.05, 0], [0.2, 0.82, 0], 0.05).rod(steel, [0.2, 0.82, 0], [2.4, 0.88, 0], 0.05).rod(steel, [-2.3, R + 0.02, 0], [-3.25, R + 0.02, 0], 0.045).box(black, [2.9, 0.95, 0], [1.3, 0.6, 0.62], 0.06)
  // fuel tank, battery box, air tanks, mud flaps, tail lamps, number plate
  under.cut(shiny, roundRect(1.05, 0.5, 0.13), 0.46, [0.75, 0.62, 0.9]).turned(black, [0.95, 0.87, 0.95], [[0.06, 0], [0.06, 0.03], [0, 0.035]]); for (const x of [0.4, 1.1]) under.box(black, [x, 0.62, 0.9], [0.06, 0.54, 0.5], 0.012)
  under.box(black, [-0.35, 0.62, 0.9], [0.62, 0.42, 0.44], 0.03).box(steel, [-0.35, 0.62, 1.125], [0.5, 0.3, 0.02], 0.006); for (const y of [0.52, 0.75]) under.rod(steel, [-0.1, y, -0.9], [1.0, y, -0.9], 0.1, 0.1, 18)
  for (const z of [-0.88, 0.88]) under.box(rubber, [-4.2, 0.55, z], [0.025, 0.56, 0.6], 0.008).box(rubber, [2.42, 0.6, z * 1.1], [0.025, 0.5, 0.34], 0.008)
  under.box(steel, [TAIL + 0.05, 0.62, 0], [0.12, 0.14, 2.3], 0.02); for (const z of [-0.9, 0.9]) under.box(stop, [TAIL - 0.02, 0.62, z], [0.03, 0.1, 0.24], 0.012).box(amber, [TAIL - 0.02, 0.62, z * 0.72], [0.03, 0.1, 0.13], 0.012)
  under.put(new THREE.PlaneGeometry(0.52, 0.13), new THREE.MeshStandardMaterial({ map: plate(), roughness: 0.5 }), [TAIL - 0.025, 0.62, 0], AFT); under.build(group)

  // ---- body sides: one painted board with wheel arches cut into it
  const long = HEAD - TAIL, mid = (HEAD + TAIL) / 2, arc = 0.66, dy = LOW - R, gap0 = Math.sqrt(arc * arc - dy * dy), a0 = Math.atan2(dy, gap0), panel = new THREE.Shape()
  panel.moveTo(TAIL, LOW); for (const x of REAR) { panel.lineTo(x - gap0, LOW); panel.absarc(x, R, arc, Math.PI - a0, a0, true) } panel.lineTo(HEAD, LOW); panel.lineTo(HEAD, SIDE); panel.lineTo(TAIL, SIDE)
  const face = new THREE.ShapeGeometry(panel, 28), fp = face.attributes.position, fu = face.attributes.uv; for (let i = 0; i < fp.count; i++) fu.setXY(i, (fp.getX(i) - TAIL) / long, (fp.getY(i) - LOW) / (SIDE - LOW))
  const rear2 = flip(face), bu = rear2.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setX(i, 1 - bu.getX(i))
  const leaf = new THREE.Shape(); leaf.moveTo(-0.055, 0); leaf.quadraticCurveTo(-0.06, -0.07, 0, -0.12); leaf.quadraticCurveTo(0.06, -0.07, 0.055, 0)
  m.box(wood, [mid, BED - 0.04, 0], [long, 0.09, 2.36], 0.01); for (let i = 0; i < 12; i++) m.box(steel, [TAIL + 0.3 + i * 0.56, BED - 0.16, 0], [0.09, 0.14, 2.3], 0.01)
  const bell = (x: number, y: number, z: number, i: number) => m.rod(shiny, [x, y, z], [x, y - 0.07, z], 0.004, 0.004, 4).turned(i % 3 ? shiny : yellow, [x, y - 0.13, z], [[0, 0.065], [0.013, 0.055], [0.02, 0.025], [0.033, 0], [0.028, 0]], undefined, 10)
  for (const s of [-1, 1]) {
    const z = s * Z; m.cut(red, panel, 0.05, [0, 0, z], undefined, 0.004).put(s > 0 ? face : rear2, sideMap, [0, 0, z + s * 0.027], [0, 0, 0], [1, 1, s])
    // rails and studs that stand proud of the paint
    m.box(teal, [mid, SIDE + 0.02, z], [long + 0.06, 0.07, 0.13], 0.02); for (const [y, mat] of [[SIDE - 0.215, yellow], [SIDE - 0.29, white], [LOW + 0.425, yellow]] as const) m.box(mat, [mid, y, z + s * 0.035], [long, 0.018, 0.03], 0.006)
    for (let i = 0; i <= 9; i++) {
      const x = TAIL + 0.03 + (i * (long - 0.06)) / 9; m.box(red, [x, SIDE - 0.5, z + s * 0.045], [0.07, 0.46, 0.05], 0.016).box(yellow, [x, SIDE - 0.5, z + s * 0.07], [0.028, 0.44, 0.02], 0.007).box(steel, [x, SIDE + 0.03, z - s * 0.06], [0.05, 0.12, 0.04], 0.01)
      for (let k = 0; k < 4; k++) m.put(ball(0.017), k % 2 ? mirror : gem[(i + k) % 3], [x, SIDE - 0.68 + k * 0.12, z + s * 0.082])
    }
    for (let i = 0; i < 46; i++) m.put(ball(0.012), mirror, [TAIL + 0.1 + i * 0.146, SIDE + 0.02, z + s * 0.068])
    // arches: leaf edging and a rim
    const wide = 1.15, rim = new THREE.Shape(); rim.absarc(0, 0, arc + 0.05, Math.PI / 2 - wide, Math.PI / 2 + wide, false); rim.absarc(0, 0, arc, Math.PI / 2 + wide, Math.PI / 2 - wide, true)
    for (const x of REAR) { m.cut(red, rim, 0.05, [x, R, z + s * 0.045], undefined, 0.012); for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - wide + (i / 14) * wide * 2; m.cut(i % 2 ? teal : yellow, leaf, 0.014, [x + Math.cos(a) * (arc + 0.035), R + Math.sin(a) * (arc + 0.035), z + s * 0.045], [0, 0, a - Math.PI / 2], 0.003) } }
    for (let i = 0; i < 52; i++) { const x = TAIL + 0.1 + i * 0.129; if (REAR.every((q) => Math.abs(x - q) > 0.62)) bell(x, LOW + 0.01, z + s * 0.03, i) }
    // steel guard between the axles, and a post beside the wheels
    for (const y of [0.42, 0.62]) m.box(shiny, [0.3, y, s * 1.17], [1.9, 0.05, 0.03], 0.012); for (const x of [-0.5, 0.3, 1.1]) m.box(steel, [x, 0.62, s * 1.14], [0.05, 0.45, 0.03], 0.008)
    m.turned(shiny, [-1.25, 0.72, s * 1.3], [[0, 0], [0.03, 0], [0.026, 0.05], [0.026, 0.62], [0.034, 0.64], [0.034, 0.68], [0, 0.7]])
  }

  // ---- tailgate, its raised corners and tassels
  m.box(red, [TAIL, 1.42, 0], [0.07, 1.36, 2.5], 0.012).put(new THREE.PlaneGeometry(2.44, 1.33), tail, [TAIL - 0.04, 1.42, 0], AFT).box(yellow, [TAIL - 0.02, 2.11, 0], [0.13, 0.05, 2.56], 0.016)
  for (let i = 0; i < 19; i++) bell(TAIL - 0.05, 0.75, -1.17 + i * 0.13, i)
  for (let i = 0; i < 9; i++) m.put(ball(0.045), gem[i % 3], [TAIL - 0.045, 2.03, -1.04 + i * 0.26], [0, 0, 0], [0.7, 1, 1])
  for (let i = 0; i < 17; i++) m.put(ball(0.016), mirror, [TAIL - 0.05, 1.315, -1.12 + i * 0.14])
  const horn = new THREE.Shape(); horn.moveTo(0, 0); horn.lineTo(0.42, 0); horn.quadraticCurveTo(0.2, 0.08, 0.13, 0.42); horn.quadraticCurveTo(0.03, 0.5, 0, 0.36)
  for (const s of [-1, 1]) {
    m.cut(red, horn, 0.06, [TAIL - 0.02, SIDE + 0.04, s * Z], undefined, 0.014).put(ball(0.055), gem[1], [TAIL + 0.09, SIDE + 0.24, s * (Z + 0.03)], [0, 0, 0], [1, 1, 0.5]).box(yellow, [TAIL - 0.03, 1.42, s * 1.24], [0.09, 1.4, 0.07], 0.02)
    // tassels: tiers of gathered cloth
    for (let k = 0; k < 6; k++) { const r = 0.05 + k * 0.012, g = new THREE.CylinderGeometry(r * 0.62, r * 1.5, 0.17, 30, 3, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.2 * Math.sin(a * 9 + k) * (0.6 - p.getY(i) * 5); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q) } g.computeVertexNormals(); m.put(g, k % 2 ? pale : cloth, [TAIL - 0.12, 1.98 - k * 0.135, s * 1.2]) }
  }

  // ---- headboard with painted wings, and the crown that hangs over the cab
  m.box(teal, [HEAD - 0.03, 2.35, 0], [0.08, 2.1, 2.5], 0.015).box(wood, [HEAD - 0.08, 2.3, 0], [0.03, 1.9, 2.3], 0.006); for (const y of [1.6, 2.2, 2.8, 3.36]) m.box(yellow, [HEAD - 0.1, y, 0], [0.04, 0.06, 2.4], 0.012)
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0, 1.42); tri.quadraticCurveTo(-0.1, 1.44, -0.16, 1.3); tri.lineTo(-0.92, 0.12); tri.quadraticCurveTo(-0.98, 0, -0.86, 0)
  const over = new THREE.Shape(); over.moveTo(1.68, 3.14); over.lineTo(1.68, 3.5); over.quadraticCurveTo(2.4, 3.62, 3.3, 4.02); over.quadraticCurveTo(3.62, 4.12, 3.6, 3.86); over.lineTo(3.42, 3.3); over.quadraticCurveTo(2.6, 3.12, 1.68, 3.14)
  const flat = (shape: THREE.Shape, u: (x: number) => number, w: (y: number) => number) => { const g = new THREE.ShapeGeometry(shape, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, u(p.getX(i)), w(p.getY(i))); return [flip(g), g] }
  const tg = flat(tri, (x) => 1 + x / 0.98, (y) => y / 1.44), og = flat(over, (x) => ((x - 1.68) / 1.94) * 0.6, (y) => (y - 3.1) / 1.0)
  m.cut(red, over, 2.46, [0, 0, 0], undefined, 0.02)
  for (const s of [-1, 1]) {
    const k0 = s > 0 ? 1 : 0; m.cut(red, tri, 0.05, [HEAD - 0.06, SIDE + 0.05, s * Z], undefined, 0.008).put(tg[k0], wing, [HEAD - 0.06, SIDE + 0.05, s * (Z + 0.027)], [0, 0, 0], [1, 1, s]).rod(yellow, [HEAD - 0.94, SIDE + 0.13, s * (Z + 0.02)], [HEAD - 0.2, SIDE + 1.4, s * (Z + 0.02)], 0.024)
    for (let i = 0; i < 11; i++) m.put(ball(0.018), i % 2 ? mirror : gem[i % 3], [HEAD - 0.92 + i * 0.072, SIDE + 0.17 + i * 0.123, s * (Z + 0.05)])
    m.box(red, [HEAD + 0.02, 2.4, s * 1.25], [0.12, 2.0, 0.07], 0.02); for (let k = 0; k < 15; k++) m.put(ball(0.022), k % 2 ? mirror : gem[k % 3], [HEAD + 0.02, 1.5 + k * 0.128, s * 1.295])
    m.put(og[k0], crown, [0, 0, s * 1.232], [0, 0, 0], [1, 1, s]).tube(yellow, [[1.68, 3.5, s * 1.23], [2.4, 3.63, s * 1.23], [3.3, 4.03, s * 1.23], [3.54, 4.06, s * 1.23]], 0.026).tube(yellow, [[1.68, 3.14, s * 1.23], [2.6, 3.15, s * 1.23], [3.42, 3.3, s * 1.23]], 0.022)
    for (let i = 0; i < 13; i++) bell(1.76 + i * 0.13, 3.14 + 0.1 * (i / 12) ** 2, s * 1.23, i)
  }
  m.put(new THREE.PlaneGeometry(2.42, 0.6).rotateY(Math.PI / 2), crown, [3.548, 3.58, 0], [0, 0, -0.31]); for (let i = 0; i < 19; i++) bell(3.46, 3.29, -1.17 + i * 0.13, i)
  // comb of cut shapes along the crown's front edge
  for (let i = 0; i < 13; i++) { const z = -1.14 + i * 0.19, h = 0.2 + 0.16 * Math.cos((z / 1.2) * 1.4), q = new THREE.Shape(); q.moveTo(-0.09, 0); q.bezierCurveTo(-0.12, h * 0.6, -0.02, h * 0.7, 0, h); q.bezierCurveTo(0.02, h * 0.7, 0.12, h * 0.6, 0.09, 0); m.cut([yellow, teal, red][i % 3], q, 0.03, [3.5, 4.04, z], FWD, 0.006).put(ball(0.026), i % 2 ? mirror : gem[i % 3], [3.525, 4.04 + h * 0.36, z]) }

  // ---- cab skin: front and sides are one curved surface, measured round from the middle of the nose
  const along = (y: number, t: P2[]) => { for (let i = 1; i < t.length; i++) if (y <= t[i][0]) return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * Math.max(0, y - t[i - 1][0])) / (t[i][0] - t[i - 1][0]); return t[t.length - 1][1] }
  const CR = 0.3, BK = 2.1, BOW = 0.05, QUARTER = Math.PI / 2, fx = (y: number) => along(y, [[0.98, 4.4], [1.5, 4.43], [1.86, 4.41], [1.96, 4.38], [2.74, 4.17], [3, 4.08]]), hw = (y: number) => along(y, [[0.98, 1.2], [1.9, 1.2], [2.74, 1.11], [3, 1.09]])
  const around = (grow = 0, dx = 0): Surface => (s, y) => {
    const w = hw(y) + grow, f = fx(y) + grow + dx, straight = w - CR, a = Math.abs(s), g = s < 0 ? -1 : 1, q = (a - straight) / CR
    if (a < straight) return new THREE.Vector3(f - BOW * (a / straight) ** 2, y, s)
    if (q < QUARTER) return new THREE.Vector3(f - BOW - CR + CR * Math.cos(q), y, g * (straight + CR * Math.sin(q)))
    return new THREE.Vector3(f - BOW - CR - (a - straight - CR * QUARTER), y, g * w)
  }
  const cab = around(), flank = (g: number): Surface => (x, y) => new THREE.Vector3(x, y, g * hw(y)), arch = 0.7
  const wind = outline([[-1.12, 1.99], [1.12, 1.99], [1.04, 2.74], [-1.04, 2.74]], 0.09), win = outline([[3.0, 2.0], [3.97, 2.0], [3.79, 2.68], [3.0, 2.68]], [0.07, 0.07, 0.12, 0.07])
  const NF = 26, NC = 12, NS = 74, ROW = 62, span = NF / 2 + NC + NS, high = 2.78
  /** how far round the nose column k sits, at height y */
  const roundTo = (k: number, y: number) => { const a = Math.abs(k), g = k < 0 ? -1 : 1, st = hw(y) - CR; return g * (a <= NF / 2 ? (a / (NF / 2)) * st : a <= NF / 2 + NC ? st + ((a - NF / 2) / NC) * CR * QUARTER : st + CR * QUARTER + ((a - NF / 2 - NC) / NS) * (fx(y) - BOW - CR - BK)) }
  const roof: P2[] = [[2.82, 0.012], [2.87, 0.04], [2.91, 0.085], [2.94, 0.15], [2.962, 0.24], [2.975, 0.38], [2.985, 0.6], [2.99, 1.02]]
  const point = (i: number, j: number) => {
    const k = i - span
    if (j > ROW) { const [y, inn] = roof[j - ROW - 1], p = cab(roundTo(k, y), y), c = (fx(y) + BK) / 2, h = (fx(y) - BK) / 2; p.x = c + (p.x - c) * (1 - inn / h); p.z *= Math.max(0, 1 - inn / hw(y)); return p }
    let y = 1.0 + ((high - 1.0) * j) / ROW; const d = Math.abs(cab(roundTo(k, y), y).x - AX)
    if (Math.abs(k) > NF / 2 + NC && d < arch) y = Math.max(y, R + 0.06 + Math.sqrt(arch * arch - d * d))
    return cab(roundTo(k, y), y)
  }
  const open = (i: number, j: number) => { if (j >= ROW) return false; const p = point(i, j).add(point(i + 1, j + 1)).multiplyScalar(0.5), k = i + 0.5 - span; return inside([roundTo(k, p.y), p.y], wind) || (Math.abs(k) > NF / 2 + NC && inside([p.x, p.y], win)) }
  orange.side = THREE.DoubleSide; m.put(skin(2 * span, ROW + roof.length, point, open, (p) => new THREE.Vector3(THREE.MathUtils.clamp(p.x, 2.7, 3.7), Math.min(p.y, 2.5), 0)), orange).box(orange, [BK + 0.01, 1.92, 0], [0.04, 1.84, 2.2], 0.01)
  const seal: P2[] = [[-0.035, 0], [-0.035, 0.012], [-0.02, 0.02], [0.03, 0.02], [0.038, 0.004]]
  m.put(patch(cab, wind, seal, false), trim).put(patch(cab, wind, [[0.02, 0.008]], true), glass)
  // painted steel bumper, wrapped round the nose
  const nose = around(0.05, 0.05), bumper: Surface = (s, y) => { const p = nose(s, 1); p.y = y; p.x += 0.015 * Math.sin(((y - 0.62) / 0.38) * Math.PI) * Math.max(0, 1 - Math.abs(s) / 1.6); return p }
  m.put(patch(bumper, outline([[-1.55, 0.64], [1.55, 0.64], [1.55, 0.99], [-1.55, 0.99]], 0.05), [[0.05, -0.12], [0, -0.03], [0, 0], [0.012, 0.008]], true), orange).put(patch(bumper, outline([[-0.28, 0.7], [0.28, 0.7], [0.28, 0.94], [-0.28, 0.94]], 0.03), [[0, 0.01], [0.014, 0.012]], true), trim); for (let i = 0; i < 4; i++) m.box(shiny, [4.522, 0.745 + i * 0.05, 0], [0.014, 0.012, 0.5], 0.004)
  for (const g of [-1, 1]) {
    // door: cut line, window, handle, stripes, painted panel, step, grab rail
    const f = flank(g), L = (p: P2[]) => p.map(([a, b]): P2 => [a * g, b])
    m.put(patch(f, win, seal, false), trim).put(patch(f, win, [[0.02, 0.006]], true), glass).put(patch(f, outline([[2.9, 1.3], [3.99, 1.36], [4.03, 1.95], [3.83, 2.76], [2.9, 2.76]], 0.06), [[-0.006, 0.0015], [0.006, 0.0015]], false), trim)
    m.put(patch(f, outline([[2.98, 1.62], [3.24, 1.62], [3.24, 1.74], [2.98, 1.74]], 0.04), [[0, 0.003]], true), trim).box(shiny, [3.11, 1.69, g * 1.214], [0.17, 0.028, 0.02], 0.008)
    for (const [y, mat] of [[1.52, yellow], [1.485, teal], [1.45, red]] as const) m.put(patch(f, outline([[2.16, y], [3.98, y], [3.98, y + 0.022], [2.16, y + 0.022]], 0.004), [[0, 0.003]], true), mat)
    m.put(patch(f, outline([[2.25, 1.66], [2.75, 1.66], [2.75, 2.16], [2.25, 2.16]], 0.05), [[0, 0], [0, 0.006], [0.01, 0.01]], true), wing)
    const lip = new THREE.Shape(); lip.absarc(0, 0, arch + 0.05, 0.5, Math.PI - 0.5, false); lip.absarc(0, 0, arch - 0.015, Math.PI - 0.5, 0.5, true); m.cut(trim, lip, 0.07, [AX, R + 0.06, g * 1.2], undefined, 0.015)
    m.box(steel, [4.02, 0.6, g * 1.1], [0.34, 0.04, 0.2], 0.012).tube(shiny, [[2.86, 1.35, g * 1.215], [2.84, 1.4, g * 1.25], [2.84, 2.3, g * 1.22], [2.86, 2.36, g * 1.17]], 0.012)
    // mirrors
    m.tube(trim, [[4.05, 2.72, g * 1.12], [4.3, 2.76, g * 1.3], [4.42, 2.6, g * 1.38], [4.42, 2.12, g * 1.38], [4.3, 2.0, g * 1.24]], 0.015); for (const [y, h] of [[2.45, 0.38], [2.14, 0.17]]) m.cut(trim, roundRect(0.22, h, 0.045), 0.07, [4.42, y, g * 1.4], [0, Math.PI / 2 - g * 0.12, 0], 0.02).box(mirror, [4.382, y, g * 1.4], [0.004, h - 0.05, 0.17], 0.002, [0, -g * 0.12, 0])
    // the big wrapped amber lamp, and the headlamps in the bumper
    const amb = outline(L([[0.72, 1.3], [1.2, 1.34], [1.36, 1.68], [0.98, 1.68]]), 0.04); m.put(patch(cab, amb, [[-0.012, 0], [-0.012, 0.014], [0.012, 0.014]], false), trim).put(patch(cab, amb, [[0.006, 0.006], [0.02, 0.026]], true), amber)
    for (let k = 0; k < 5; k++) { const y = 1.37 + k * 0.06, a = 0.8 + k * 0.04, b = 1.2 + k * 0.03; m.put(patch(cab, outline(L([[a, y], [b, y], [b, y + 0.006], [a, y + 0.006]]), 0.002), [[0, 0.028]], true), trim) }
    const hl = outline(L([[0.6, 0.72], [1.08, 0.72], [1.1, 0.93], [0.6, 0.93]]), 0.03); m.put(patch(bumper, hl, [[-0.012, 0.004], [-0.012, 0.022], [0.006, 0.022], [0.012, 0.011]], true), trim).put(patch(bumper, hl, [[0.006, 0.05]], true), lens)
    for (const s of [0.71, 0.93]) { const p = bumper(s * g, 0.825); m.turned(mirror, [p.x + 0.004, 0.825, p.z], [[0.085, 0.045], [0.07, 0.018], [0.03, 0.006]], OUT, 24).put(ball(0.03), head, [p.x + 0.03, 0.825, p.z]) }
    m.put(patch(bumper, outline(L([[0.34, 0.8], [0.52, 0.8], [0.52, 0.86], [0.34, 0.86]]), 0.02), [[0, 0], [0, 0.014], [0.006, 0.02]], true), amber)
  }
  // front panel: lettering, black grille with bright bars, badge
  const plaque = drawn(1024, 128, (c, w, h) => { c.fillStyle = '#e2560f'; c.fillRect(0, 0, w, h); c.translate(w, 0); c.scale(-1, 1); word(c, 'H&M CEMENT', w / 2, h / 2 + 4, 96, '#fff', INK) }); m.put(patch(cab, outline([[-0.48, 1.74], [0.48, 1.74], [0.48, 1.86], [-0.48, 1.86]], 0.01), [[0, 0.003]], true), dusty(phys({ map: plaque, roughness: 0.3, clearcoat: 0.7 }), 0.5))
  const gr = outline([[-0.56, 1.14], [0.56, 1.14], [0.88, 1.66], [-0.88, 1.66]], 0.06); m.put(patch(cab, gr, [[-0.02, 0], [-0.02, 0.018], [0, 0.022], [0.012, 0.012]], false), shiny).put(patch(cab, gr, [[0.004, 0.005]], true), trim)
  for (let k = 0; k < 4; k++) { const y = 1.21 + k * 0.11, w = 0.54 + (y - 1.14) * 0.58; m.put(patch(cab, outline([[-w, y], [w, y], [w + 0.03, y + 0.045], [-w - 0.03, y + 0.045]], 0.012), [[0, 0], [0, 0.018], [0.01, 0.032]], true), k % 2 ? orange : shiny) }
  for (let i = 0; i < 23; i++) { const z = -0.55 + i * 0.05, p = cab(z, 1.4); m.box(shiny, [p.x + 0.008, 1.4, z], [0.012, 0.44, 0.007], 0) }
  m.turned(shiny, [4.44, 1.42, 0], [[0, 0.02], [0.11, 0.02], [0.12, 0.04], [0.105, 0.055], [0.09, 0.04]], OUT).turned(red, [4.44, 1.42, 0], [[0.092, 0.038], [0.05, 0.054], [0, 0.056]], OUT)
  // the decorated board and fringe below the bumper
  m.rod(shiny, [4.62, 1.03, -1.2], [4.62, 1.03, 1.2], 0.022, 0.022, 16); for (const z of [-1.0, -0.36, 0.36, 1.0]) m.rod(shiny, [4.44, 0.9, z], [4.62, 1.03, z], 0.014)
  m.box(red, [4.6, 0.53, 0], [0.07, 0.24, 2.56], 0.02).put(new THREE.PlaneGeometry(2.5, 0.22), board, [4.637, 0.53, 0], FWD).box(yellow, [4.6, 0.655, 0], [0.1, 0.025, 2.6], 0.008)
  for (const s of [-1, 1]) m.box(red, [4.42, 0.53, s * 1.26], [0.36, 0.24, 0.05], 0.015).put(new THREE.PlaneGeometry(0.34, 0.22), yellow, [4.42, 0.53, s * 1.287], [0, s > 0 ? 0 : Math.PI, 0])
  for (let i = 0; i < 27; i++) { const z = -1.22 + i * 0.094; m.cut([teal, yellow, red][i % 3], leaf, 0.008, [4.6, 0.42, z], FWD, 0.002); if (i % 2) bell(4.62, 0.44, z, i) }
  for (const z of [-1.18, 1.18]) { m.rod(shiny, [4.6, 0.66, z], [4.62, 1.55, z], 0.012).put(ball(0.035), mirror, [4.62, 1.58, z]); for (let k = 0; k < 4; k++) m.turned(k % 2 ? yellow : red, [4.61, 1.0 + k * 0.14, z], [[0.012, -0.03], [0.035, 0], [0.012, 0.03]], undefined, 12) }
  // wipers, and tassels hung inside the glass
  for (const z of [-0.55, 0.3]) m.rod(trim, [4.42, 1.97, z], [4.31, 2.34, z + 0.42], 0.009).rod(trim, [4.405, 2.08, z + 0.08], [4.265, 2.56, z + 0.52], 0.012)
  for (let i = 0; i < 25; i++) { const z = -0.94 + i * 0.078, x = 4.1 - 0.03 * Math.abs(z); m.rod([red, yellow, teal][i % 3], [x, 2.7, z], [x, 2.62 - 0.05 * Math.cos(z * 3), z], 0.014, 0.022, 6) }
  // inside: floor, dash, wheel, seats
  const vinyl = matt('#3a2a22', 0.8), dash = matt('#2b2927', 0.7); m.box(dash, [3.2, 1.3, 0], [2.0, 0.06, 2.2], 0.01).box(dash, [4.1, 1.78, 0], [0.42, 0.34, 2.1], 0.08).put(new THREE.TorusGeometry(0.23, 0.017, 10, 32), trim, [3.76, 2.02, 0.55], [0, Math.PI / 2, 0.55]).rod(trim, [3.76, 2.02, 0.55], [4.0, 1.76, 0.55], 0.025).box(red, [2.4, 1.6, 0], [0.5, 0.2, 2.1], 0.06)
  for (const z of [-0.55, 0.55]) m.box(vinyl, [3.1, 1.56, z], [0.56, 0.18, 0.6], 0.06).box(vinyl, [2.8, 1.95, z], [0.16, 0.74, 0.56], 0.07, [0, 0, 0.14]).box(white, [2.77, 2.33, z], [0.12, 0.16, 0.36], 0.05)
  // exhaust, air intake, roof horns
  m.rod(steel, [1.95, 0.8, -1.02], [1.95, 2.9, -1.02], 0.06, 0.06, 18).box(black, [1.93, 2.0, 0.75], [0.2, 1.6, 0.3], 0.05); for (const z of [-0.5, -0.36]) m.turned(shiny, [3.62, 3.04, z], [[0.018, 0], [0.022, 0.3], [0.036, 0.42], [0.07, 0.48], [0.066, 0.48]], OUT, 20)
  m.build(body)

  // ---- wheels: ribbed tyres with lettering, ten-stud rims, painted hubs
  const tyre = (w: Model, z: number) => { w.turned(rubber, [0, 0, z], [[0.29, -0.11], [0.36, -0.135], [0.45, -0.14], [0.5, -0.12], [R - 0.004, -0.095], [R, -0.06], [R, 0.06], [R - 0.004, 0.095], [0.5, 0.12], [0.45, 0.14], [0.36, 0.135], [0.29, 0.11]], LIE, 56); for (let i = 0; i < 44; i++) { const a = (i * Math.PI) / 22; for (const k of [-1, 1]) w.box(rubber, [Math.cos(a) * (R + 0.003), Math.sin(a) * (R + 0.003), z + k * 0.066], [0.022, 0.042, 0.075], 0, [0, k * 0.4, a]) } }
  const wall = new THREE.MeshStandardMaterial({ map: tyreArt(), roughness: 0.9 }), ring = new THREE.RingGeometry(0.335, 0.475, 56, 1), rp = ring.attributes.position; for (let i = 0; i < rp.count; i++) ring.attributes.uv.setXY(i, 0.5 + rp.getX(i) / 0.98, 0.5 + rp.getY(i) / 0.98)
  const front = new Model(), rear = new Model(); tyre(front, 0); tyre(rear, 0.15); tyre(rear, -0.16)
  front.put(ring, wall, [0, 0, 0.1425]).turned(yellow, [0, 0, 0], [[0.3, 0.125], [0.315, 0.14], [0.3, 0.115], [0.28, 0.06], [0.24, 0.05], [0.2, 0.085], [0.17, 0.09], [0, 0.09]], LIE, 48).turned(red, [0, 0, 0], [[0.12, 0.09], [0.11, 0.13], [0.085, 0.15], [0.08, 0.2], [0.05, 0.215], [0, 0.218]], LIE).turned(teal, [0, 0, 0], [[0.3, 0.128], [0.288, 0.1], [0.278, 0.07]], LIE, 48)
  rear.put(ring, wall, [0, 0, 0.2925]).turned(yellow, [0, 0, 0], [[0.3, 0.275], [0.315, 0.29], [0.295, 0.26], [0.28, 0.12], [0.26, 0.06], [0.19, 0.03], [0, 0.03]], LIE, 48).turned(red, [0, 0, 0], [[0.297, 0.27], [0.284, 0.16], [0.281, 0.13]], LIE, 48).turned(teal, [0, 0, 0], [[0.13, 0.03], [0.125, 0.16], [0.1, 0.2], [0.07, 0.26], [0, 0.265]], LIE).turned(shiny, [0, 0, 0], [[0.05, 0.262], [0.045, 0.28], [0, 0.284]], LIE)
  for (const [w, r, z, hole] of [[front, 0.15, 0.09, 0.072], [rear, 0.165, 0.03, 0.05]] as const) for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, b = a + Math.PI / 10; w.rod(shiny, [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(a) * r, Math.sin(a) * r, z + 0.035], 0.017, 0.014, 6).put(new THREE.CircleGeometry(0.026, 14), trim, [Math.cos(b) * 0.222, Math.sin(b) * 0.222, hole]) }
  const f0 = front.build(), r0 = rear.build(), wheels: THREE.Object3D[] = []
  for (const x of AXLES) for (const z of [-1, 1]) { const w = new THREE.Group(), spin = (x > 0 ? f0 : r0).clone(); w.add(spin); w.position.set(x, R, z * (x > 0 ? 1.0 : 0.85)); if (z < 0) w.rotation.y = Math.PI; group.add(w); wheels.push(spin) }

  // ---- the load, with two ropes over it
  const total = COLS * LAYERS * 3, load = new THREE.InstancedMesh(sack, paper, total - OFF), mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), tone = new THREE.Color()
  for (let i = OFF; i < total; i++) { const s = slot(i); load.setMatrixAt(i - OFF, mat.compose(new THREE.Vector3(...s.at), q.setFromEuler(e.set(Math.sin(i * 7.7) * 0.045, s.turn, Math.sin(i * 3.1) * 0.05)), one)); load.setColorAt(i - OFF, tone.setScalar(0.88 + 0.16 * Math.abs(Math.sin(i * 5.3)))) }
  load.castShadow = load.receiveShadow = true; load.frustumCulled = false; body.add(load)
  const ropes = new Model(), hemp = matt('#c9b98f', 0.95); for (const x of [-2.6, 0.2]) ropes.tube(hemp, [[x, SIDE, 1.3], [x + 0.03, 2.4, 1.2], [x, 2.84, 1.13], [x - 0.02, 2.91, 0.9], [x, 2.91, -0.9], [x, 2.84, -1.13], [x + 0.03, 2.4, -1.2], [x, SIDE, -1.3]], 0.013, 60, 6); ropes.build(body)

  let was = 0, speed = 0, dip = 0, fall = 0
  return {
    group, body,
    /** Rolls to x. The body leans on its springs from the real change in speed, so it settles after it stops. */
    drive(x: number, dt: number, calm: boolean) {
      group.position.x = x; const v = THREE.MathUtils.clamp((x - was) / Math.max(dt, 0.004), -30, 30); was = x
      const push = THREE.MathUtils.clamp((v - speed) / Math.max(dt, 0.004), -14, 14); speed += (v - speed) * Math.min(1, dt * 10)
      fall += (-dip * 60 - fall * 5 + push * 0.04) * dt; dip += fall * dt; dip = THREE.MathUtils.clamp(dip, -0.018, 0.018)
      if (calm) dip = 0
      body.rotation.z = dip; body.position.y = calm ? 0 : Math.sin(x * 2.3) * Math.min(1, Math.abs(speed) / 6) * 0.01; body.rotation.x = calm ? 0 : Math.sin(x * 1.3) * Math.min(1, Math.abs(speed) / 6) * 0.005
      wheels.forEach((w, i) => { w.rotation.z = (i % 2 ? -1 : 1) * (x / R) }); stop.emissiveIntensity = push < -1 ? 3 : 0.25
      return speed
    },
  }
}
