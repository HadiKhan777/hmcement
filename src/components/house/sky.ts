// Sky, clouds, sun, fog and reflections for one long day, set by a position between moods.
// The clouds are a baked picture (clouds.py): red is how thick, green is light from the morning sun, blue is light from the evening sun.
import * as THREE from 'three'
import { world } from './kit'

const MOODS = {
  dawn: { skyEl: 9, el: 15, az: 128, sunI: 4.2, hemiI: 0.75, envI: 0.75, side: 0, fogD: 0.0042, exp: 0.62, night: 0, glow: 1.0, sunC: '#ffcb96', hemiS: '#cddcf2', hemiG: '#8a6c4c', fogC: '#e9cdb0', top: '#2464b8', mid: '#7db2e6', low: '#ffdcb4', glowC: '#ffb066', lit: '#fff0dc', shade: '#8c9cba' },
  noon: { skyEl: 36, el: 46, az: 160, sunI: 4.2, hemiI: 0.75, envI: 0.8, side: 0, fogD: 0.0028, exp: 0.6, night: 0, glow: 0.5, sunC: '#fff1dc', hemiS: '#cfe2fb', hemiG: '#8a745a', fogC: '#cfe0ec', top: '#1a58ae', mid: '#5b9ade', low: '#cfe4f2', glowC: '#fff2d8', lit: '#ffffff', shade: '#8ea4c4' },
  late: { skyEl: 10, el: 20, az: 232, sunI: 4.4, hemiI: 0.62, envI: 0.72, side: 1, fogD: 0.004, exp: 0.64, night: 0, glow: 1.1, sunC: '#ffbd78', hemiS: '#dcd8ea', hemiG: '#74583e', fogC: '#f0c49a', top: '#1f5cb0', mid: '#79aee2', low: '#ffd6a4', glowC: '#ff9a48', lit: '#ffeccc', shade: '#93a3c2' },
  dusk: { skyEl: 1, el: 9, az: 248, sunI: 0.75, hemiI: 0.5, envI: 0.5, side: 1, fogD: 0.0055, exp: 0.95, night: 0.72, glow: 1.0, sunC: '#ff9468', hemiS: '#6f7fb2', hemiG: '#3a2c28', fogC: '#54506c', top: '#0b1c4a', mid: '#2f4684', low: '#e08a5c', glowC: '#ff8a3c', lit: '#f0a884', shade: '#2c3560' },
}
export type Mood = keyof typeof MOODS
type Cols = 'sunC' | 'hemiS' | 'hemiG' | 'fogC' | 'top' | 'mid' | 'low' | 'glowC' | 'lit' | 'shade'
type State = Record<string, number> & { [k in Cols]: never }

const VERT = 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'
const FRAG = `uniform float n, uTime, uSide, uGlow, uGain; uniform vec3 top, mid, low, glowC, lit, shade, haze, sunD; uniform sampler2D uCl; varying vec3 d;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }
  void main(){
    vec3 v = normalize(d); float y = max(v.y, 0.), s = max(dot(v, sunD), 0.), near = pow(max(dot(normalize(v.xz + 1e-5), normalize(sunD.xz)), 0.), 2.);
    vec3 c = mix(low, mid, smoothstep(0., .2, y)); c = mix(c, top, smoothstep(.1, .72, y));
    c = mix(c, glowC, (.55 * near * exp(-y * 7.) + .28 * pow(s, 7.)) * uGlow);
    vec3 q = floor(v * 420.); c += vec3(.8, .85, 1.) * step(.9982, h(q)) * smoothstep(.1, .4, y) * h(q + 1.) * smoothstep(.3, .72, n) * 1.4;
    float el = asin(clamp(v.y, 0., 1.)) / 1.0472, az = atan(v.x, -v.z) / 6.28318;
    // the seam at the back must not blur
    vec2 uv = vec2(az + uTime * .00012, pow(el, .714)), gx = dFdx(uv), gy = dFdy(uv); gx.x = fract(gx.x + .5) - .5; gy.x = fract(gy.x + .5) - .5; vec3 k = textureGrad(uCl, uv, gx, gy).rgb; k.r *= smoothstep(1., .86, el);
    float sun = mix(k.g, k.b, uSide), a = k.r * smoothstep(0., .035, y); vec3 cc = mix(shade, lit * 1.18, smoothstep(.12, .82, sun));
    cc += glowC * uGlow * pow(s, 10.) * (1. - k.r) * .9; cc = mix(cc, mix(low, glowC, near * .5 * uGlow), .7 * exp(-y * 11.));
    c = mix(c, cc, a) + glowC * (pow(s, 900.) * 9. + pow(s, 90.) * .5) * uGlow * (1. - .85 * k.r) * (1. - n);
    c = mix(c, haze, exp(-y * 34.) * .85);
    gl_FragColor = vec4(c * uGain, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function createSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadow: number) {
  const night = { value: 0 }, cl = new THREE.TextureLoader().load(shadow < 2000 ? '/house/clouds-small.webp' : '/house/clouds.webp', () => { made = -999; last = '' }); cl.wrapS = THREE.RepeatWrapping; cl.anisotropy = 4
  const C = () => ({ value: new THREE.Color() }), U = { n: night, uTime: world.time, uSide: { value: 0 }, uGlow: { value: 1 }, uGain: { value: 1 }, top: C(), mid: C(), low: C(), glowC: C(), lit: C(), shade: C(), haze: C(), sunD: { value: new THREE.Vector3(0, 1, 0) }, uCl: { value: cl } }
  const paintSky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: VERT, fragmentShader: FRAG }), ball = new THREE.SphereGeometry(1500, 48, 32)
  const dome = new THREE.Mesh(ball, paintSky); dome.renderOrder = -2; dome.frustumCulled = false; scene.add(dome)
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -18, near: 1, far: 160 }); scene.add(sun, sun.target)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(hemi)
  const fog = (scene.fog = new THREE.FogExp2(0xffffff, 0.004))
  const mini = new THREE.Scene(), floor = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial()); floor.rotation.x = -Math.PI / 2; floor.position.y = -2; mini.add(new THREE.Mesh(ball, paintSky), floor)
  const pmrem = new THREE.PMREMGenerator(renderer); let rt: THREE.WebGLRenderTarget | null = null, made = -999
  const dir = (el: number, az: number) => { const e = el * Math.PI / 180, a = az * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)) }
  const c1 = new THREE.Color(), c2 = new THREE.Color()
  let last = ''
  return {
    night,
    /** Blend from mood a to mood b. key orders the day, so reflections are only redrawn when it has moved enough. */
    set(a: Mood, b: Mood, k: number) {
      const id = `${a}${b}${k.toFixed(3)}`; if (id === last) return
      last = id
      const A = MOODS[a] as unknown as State, B = MOODS[b] as unknown as State, v = (n: string) => A[n] + (B[n] - A[n]) * k
      const col = (n: string) => c1.set(A[n]).lerp(c2.set(B[n]), k)
      for (const n of ['top', 'mid', 'low', 'glowC', 'lit', 'shade'] as const) U[n].value.copy(col(n))
      U.sunD.value.copy(dir(v('skyEl'), v('az'))); U.uSide.value = v('side'); U.uGlow.value = v('glow'); U.uGain.value = 1.25 - 0.55 * v('night')
      sun.position.copy(dir(v('el'), v('az'))).multiplyScalar(80); sun.color.copy(col('sunC')); sun.intensity = v('sunI')
      hemi.color.copy(col('hemiS')); hemi.groundColor.copy(col('hemiG')); hemi.intensity = v('hemiI')
      fog.color.copy(col('fogC')); U.haze.value.copy(fog.color); fog.density = v('fogD'); renderer.toneMappingExposure = v('exp'); night.value = v('night'); scene.environmentIntensity = v('envI')
      floor.material.color.copy(col('hemiG')).multiplyScalar(0.7)
      const key = v('skyEl') * 3 + v('az') + v('night') * 60
      if (Math.abs(key - made) > 5) { made = key; rt?.dispose(); rt = pmrem.fromScene(mini, 0, 1, 2500); scene.environment = rt.texture }
    },
    dispose() { rt?.dispose(); pmrem.dispose() },
  }
}
