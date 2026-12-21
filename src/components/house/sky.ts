// Sky, sun, fog and reflections for one long day, set by a position between moods.
import * as THREE from 'three'
import { NOISE, world } from './kit'
import { Sky } from 'three/examples/jsm/objects/Sky.js'

const MOODS = {
  dawn: { skyEl: 7, el: 13, az: 122, sunI: 3.2, hemiI: 0.6, envI: 0.62, turb: 5, ray: 2, mie: 0.006, fogD: 0.0075, exp: 0.62, night: 0, sunC: '#ffc58a', hemiS: '#dcd3dc', hemiG: '#6a5540', fogC: '#dfc0a2' },
  noon: { skyEl: 34, el: 46, az: 165, sunI: 3.3, hemiI: 0.6, envI: 0.7, turb: 3, ray: 1.1, mie: 0.004, fogD: 0.0045, exp: 0.6, night: 0, sunC: '#fff0da', hemiS: '#d5e2f7', hemiG: '#7a6650', fogC: '#cdd3d6' },
  late: { skyEl: 9, el: 19, az: 232, sunI: 3.7, hemiI: 0.5, envI: 0.62, turb: 5, ray: 2.2, mie: 0.006, fogD: 0.006, exp: 0.66, night: 0, sunC: '#ffb870', hemiS: '#eed0b6', hemiG: '#5f4a36', fogC: '#e2b48c' },
  dusk: { skyEl: -1.5, el: 9, az: 248, sunI: 0.75, hemiI: 0.5, envI: 0.5, turb: 6, ray: 3, mie: 0.006, fogD: 0.007, exp: 0.95, night: 0.72, sunC: '#ff9468', hemiS: '#6f7fb2', hemiG: '#3a2c28', fogC: '#4d4a66' },
}
export type Mood = keyof typeof MOODS
type Cols = 'sunC' | 'hemiS' | 'hemiG' | 'fogC'
type State = Record<string, number> & { [k in Cols]: never }

export function createSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene, shadow: number) {
  const sky = new Sky(); sky.scale.setScalar(4000); sky.renderOrder = -3; sky.frustumCulled = false; scene.add(sky)
  const night = { value: 0 }, cloud = new THREE.Color()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, transparent: true, fog: false, uniforms: { n: night, uTime: world.time, uCloud: { value: cloud } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: NOISE + `uniform float n, uTime; uniform vec3 uCloud; varying vec3 d; float h(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }
      void main(){ float y = max(d.y, 0.); float w = smoothstep(-.4, 1., dot(normalize(d.xz), vec2(-.93, .37)));
        vec3 c = mix(mix(vec3(.13, .12, .24), vec3(.95, .36, .16), w), vec3(.02, .04, .13), pow(smoothstep(0., .55, y), .62));
        vec3 q = floor(d * 420.); c += vec3(.8, .85, 1.) * step(.9984, h(q)) * smoothstep(.12, .4, y) * h(q + 1.);
        float na = smoothstep(0., .7, n);
        vec2 p = d.xz / (max(d.y, 0.) + .16) * 1.5 + uTime * .004; float f = fbm(vec3(p, 1.)) * .7 + fbm(vec3(p * 3.1, 4.)) * .3, g = fbm(vec3(p + vec2(.12, .05), 1.)) * .7 + fbm(vec3(p * 3.1 + vec2(.3, .1), 4.)) * .3;
        float ca = smoothstep(.5, .74, f) * smoothstep(.02, .2, d.y) * .8; vec3 cc = uCloud * (.72 + clamp((f - g) * 3., -.25, .5));
        float al = ca + na * (1. - ca); gl_FragColor = vec4((cc * ca + c * na * (1. - ca)) / max(al, 1e-4), al); }`,
  }))
  dome.renderOrder = -2; dome.frustumCulled = false; scene.add(dome)
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -18, near: 1, far: 160 }); scene.add(sun, sun.target)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(hemi)
  const fog = (scene.fog = new THREE.FogExp2(0xffffff, 0.004))
  const mini = new THREE.Scene(), sky2 = new Sky(), floor = new THREE.Mesh(new THREE.CircleGeometry(900, 24), new THREE.MeshBasicMaterial())
  sky2.scale.setScalar(2000); floor.rotation.x = -Math.PI / 2; floor.position.y = -2; mini.add(sky2, floor)
  const pmrem = new THREE.PMREMGenerator(renderer); let rt: THREE.WebGLRenderTarget | null = null, made = -9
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
      for (const s of [sky, sky2]) { const u = s.material.uniforms; u.turbidity.value = v('turb'); u.rayleigh.value = v('ray'); u.mieCoefficient.value = v('mie'); u.mieDirectionalG.value = 0.8; u.sunPosition.value.copy(dir(v('skyEl'), v('az'))) }
      sun.position.copy(dir(v('el'), v('az'))).multiplyScalar(80); sun.color.copy(col('sunC')); sun.intensity = v('sunI')
      hemi.color.copy(col('hemiS')); hemi.groundColor.copy(col('hemiG')); hemi.intensity = v('hemiI')
      fog.color.copy(col('fogC')); cloud.copy(fog.color).lerp(c1.set('#ffffff'), 0.35).multiplyScalar(1.9 - 1.75 * v('night')); fog.density = v('fogD'); renderer.toneMappingExposure = v('exp'); night.value = v('night'); scene.environmentIntensity = v('envI')
      floor.material.color.copy(col('hemiG'))
      const key = v('skyEl') * 3 + v('az') + v('night') * 60
      if (Math.abs(key - made) > 5) { made = key; rt?.dispose(); rt = pmrem.fromScene(mini, 0, 1, 2500); scene.environment = rt.texture }
    },
    dispose() { rt?.dispose(); pmrem.dispose() },
  }
}
