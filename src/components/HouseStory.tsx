'use client'

import Image from 'next/image'
import { PointerEvent, useEffect, useRef, useState } from 'react'
import ProductCard from './ProductCard'
import { products } from '@/lib/products'
import type { House } from './house/scene'

const pick = (...ids: number[]) => ids.map((id) => products.find((p) => p.id === id)!)

const CHAPTERS = [
  { title: 'Morning. The truck is early.', text: 'Before there is a house there is a pile of paper bags on bare ground. Lift them onto a pallet. Cement hates a wet floor.' },
  { title: 'First, the part nobody will ever see', text: 'Footings spend their whole life in the soil. Some ground here carries sulphates that eat ordinary concrete, so this is where sulphate-resisting cement goes.' },
  { title: 'Twelve columns learn to stand', text: 'Steel first, then concrete around it, then a floor on top. Then all of it again. Ordinary Portland cement carries every kilo of what comes next.' },
  { title: 'Then one block. And another.', text: 'Nobody remembers this part. It is weeks of the same small job, and it is what makes it a house and not a frame.' },
  { title: 'One day, the scaffolding comes down', text: 'Plaster climbs the walls and the blocks disappear. There is a door now. Somebody argues about the colour of the bricks.' },
  { title: 'And one evening, the lights come on', text: 'You will never think about the cement again. That is how you know it was good.' },
]

const LAYERS = [
  { name: 'Foundation', at: 1, title: 'In the ground: SRC', text: 'Sulphate-resisting cement. Ask your engineer for a soil test before you choose.', bags: pick(2, 6) },
  { name: 'Frame', at: 2, title: 'Holding it up: OPC', text: 'Columns, beams and slabs. Try to pour a whole slab from one brand and one delivery.', bags: pick(3, 11) },
  { name: 'Walls', at: 3, title: 'Block by block: OPC', text: 'Blocks, mortar and plaster. Order as you go, so bags are not left standing in damp weather.', bags: pick(4, 1) },
  { name: 'Finish', at: 4, title: 'What people touch: white', text: 'Terrazzo, tile joints and smooth white finishes. Let a small sample dry before you judge the colour.', bags: pick(12, 14) },
]

export default function HouseStory() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), counter = useRef<HTMLElement>(null)
  const house = useRef<House | null>(null), own = useRef(4), drag = useRef<{ x: number; y: number } | null>(null)
  const [ready, setReady] = useState(false), [still, setStill] = useState(0), [stand, setStand] = useState(4)
  const layer = LAYERS[Math.min(3, Math.max(0, Math.ceil(stand - 0.05) - 1))]

  useEffect(() => {
    const el = root.current!, view = canvas.current!, parts = [...el.querySelectorAll<HTMLElement>('[data-part]')]
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let alive = true, seen = true, frame = 0, blocks = -1, tone = ''
    // Place in the story: whole numbers are the tops of the parts, so parts can be any height.
    const place = () => {
      const y = scrollY - el.offsetTop
      let i = 0
      while (i < parts.length - 1 && y >= parts[i + 1].offsetTop) i++
      const from = parts[i].offsetTop, to = parts[i + 1]?.offsetTop ?? el.offsetHeight - innerHeight
      const t = i + Math.min(1, Math.max(0, (y - from) / Math.max(1, to - from)))
      return calm && t < 7 ? (t < 0.5 ? 0 : Math.floor(t) + 0.98) : t
    }
    const words = (t: number, night: number) => {
      let most = 0
      parts.forEach((p, i) => {
        const k = t - i, on = i === 0 ? 1 - Math.max(0, (k - 0.12) / 0.2) : i === parts.length - 1 ? (k + 0.02) / 0.1 : Math.min((k - 0.08) / 0.12, (1 - innerHeight / p.offsetHeight - k) / 0.06), show = Math.min(1, Math.max(0, on))
        most = Math.max(most, show)
        p.style.setProperty('--on', String(show))
        p.toggleAttribute('data-off', on <= 0)
      })
      el.style.setProperty('--words', String(most))
      const now = night > 0.35 ? 'night' : 'day'
      if (now !== tone) el.dataset.tone = tone = now
      setStill(t < 0.35 ? 3 : t < 3 ? 0 : t < 4 ? 1 : t < 5 ? 2 : 3)
    }
    const fallback = () => { const t = place(); words(t, t < 0.35 || t >= 5 ? 1 : 0) }
    const loop = (ms: number) => {
      if (!alive) return
      frame = requestAnimationFrame(loop)
      const h = house.current
      if (!h || !seen || document.hidden) return
      const f = h.draw(place(), own.current, ms / 1000, !!drag.current)
      words(f.t, f.night)
      if (f.blocks !== blocks && counter.current) counter.current.textContent = (blocks = f.blocks).toLocaleString('en-PK')
      if (f.ready) setReady(true)
    }
    const near = new IntersectionObserver(([e]) => { seen = e.isIntersecting })
    near.observe(el)
    fallback()
    addEventListener('scroll', fallback, { passive: true })
    const size = () => house.current?.resize()
    // phones drop the 3D when graphics memory runs out: go back to the pictures instead of a dead screen
    const lost = (e: Event) => {
      e.preventDefault(); cancelAnimationFrame(frame); house.current = null; setReady(false)
      removeEventListener('resize', size); addEventListener('scroll', fallback, { passive: true }); fallback()
      console.warn('3D stopped by the browser, showing pictures instead.')
    }
    view.addEventListener('webglcontextlost', lost)
    import('./house/scene').then(({ createHouse }) => createHouse(view, { small: innerWidth < 900 || matchMedia('(pointer: coarse)').matches, calm })).then((h) => {
      if (!alive) { h.dispose(); return }
      house.current = h
      h.resize()
      return house.current.warm()
    }).then(() => {
      if (!alive) return
      removeEventListener('scroll', fallback)
      addEventListener('resize', size)
      frame = requestAnimationFrame(loop)
    }).catch((e) => console.warn('No 3D here, showing pictures instead.', e))
    return () => { alive = false; cancelAnimationFrame(frame); near.disconnect(); view.removeEventListener('webglcontextlost', lost); removeEventListener('scroll', fallback); removeEventListener('resize', size); house.current?.dispose(); house.current = null }
  }, [])

  const choose = (v: number) => { own.current = v; setStand(v) }
  const down = (e: PointerEvent<HTMLElement>) => { if ((e.target as HTMLElement).closest('a, button, input, label, article')) return; drag.current = { x: e.clientX, y: e.clientY } }
  const move = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse') house.current?.point(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1)
    if (!drag.current) return
    house.current?.turn(e.clientX - drag.current.x, e.pointerType === 'mouse' ? e.clientY - drag.current.y : 0)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const up = () => { drag.current = null }

  return (
    <div className={`story${ready ? ' live' : ''}`} ref={root} data-tone="night" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
      <div className="scene" aria-hidden="true">
        {!ready && <div><Image src={`/house-${still + 1}.webp`} alt="" fill sizes="(max-width: 900px) 360px, (max-aspect-ratio: 16/9) 178vh, 100vw" quality={75} priority /></div>}
        <canvas ref={canvas} />
      </div>
      <header className="part first" data-part>
        <div className="words">
          <h1>Every house starts as a stack of bags</h1>
          <p>Scroll, and we will take this one back to the beginning. Drag to look around.</p>
        </div>
      </header>
      {CHAPTERS.map((c, i) => (
        <section key={c.title} className={i === 3 ? 'part long' : i ? 'part' : 'part slow'} data-part>
          <div className="words">
            <h2>{c.title}</h2>
            <p>{c.text}</p>
            {i === 3 && <p className="count" aria-hidden="true"><b ref={counter}>0</b> blocks so far</p>}
          </div>
        </section>
      ))}
      <section className="part last" data-part aria-label="Look inside the house">
        <div className="words">
          <h2>Now take it apart</h2>
          <p>Drag the house to walk around it. Pull the slider to see what is holding it up.</p>
          <div className="pull">
            <input type="range" min={1} max={4} step={0.01} value={stand} aria-label="How much of the house is standing" aria-valuetext={layer.name} onChange={(e) => choose(Number(e.target.value))} />
            <div>{LAYERS.map((l) => <button key={l.name} type="button" aria-pressed={l === layer} onClick={() => choose(l.at)}>{l.name}</button>)}</div>
          </div>
          <div className="layer" aria-live="polite">
            <h3>{layer.title}</h3>
            <p>{layer.text}</p>
          </div>
          <div className="bags two">{layer.bags.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </div>
      </section>
    </div>
  )
}
