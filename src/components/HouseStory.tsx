'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import ProductCard from './ProductCard'
import { products } from '@/lib/products'

const pick = (...ids: number[]) => ids.map((id) => products.find((p) => p.id === id)!)

const STAGES = [
  {
    title: 'It starts in the ground',
    text: 'Footings sit in soil for the life of the house, and some soil and groundwater carries sulphates that eat ordinary concrete. Sulphate-resisting cement, sold as SRC, is made for that.',
    ask: 'Ask your engineer for a soil test before you choose.',
    bags: pick(2, 6),
  },
  {
    title: 'Then it has to stand',
    text: 'Columns, beams and slabs carry everything above them. This is where most of the cement in a house goes, and it is the job ordinary Portland cement, or OPC, is made for.',
    ask: 'Try to pour a whole slab from one brand and one delivery.',
    bags: pick(3, 11),
  },
  {
    title: 'Walls go up, block by block',
    text: 'Blocks, mortar and plaster need cement too, in smaller batches over many weeks. Order as you go, so bags are not left standing through damp weather.',
    ask: 'Keep bags off the floor, under cover and away from the walls.',
    bags: pick(4, 1),
  },
  {
    title: 'And one evening the lights come on',
    text: 'White cement is for the parts people see and touch: terrazzo, tile joints, smooth white finishes. A few bags go a long way.',
    ask: 'Mix a small sample first and let it dry before you judge the colour.',
    bags: pick(12, 14),
  },
]

export default function HouseStory() {
  const [stage, setStage] = useState(0)
  const steps = useRef<(HTMLElement | null)[]>([])

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setStage(Number((e.target as HTMLElement).dataset.stage))),
      { rootMargin: '-50% 0px -50% 0px' }
    )
    steps.current.forEach((el) => el && seen.observe(el))
    return () => seen.disconnect()
  }, [])

  return (
    <div className="story">
      <div className="scene" aria-hidden="true">
        {STAGES.map((_, i) => (
          <Image key={i} src={`/house-${i + 1}.webp`} alt="" fill sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" quality={85} priority={i === 0} className={i <= stage ? 'on' : ''} />
        ))}
      </div>
      <header className="step opening" data-stage={0} ref={(el) => { steps.current[0] = el }}>
        <h1>Every house starts as a stack of bags</h1>
        <p>We deliver cement from Pakistan&rsquo;s best-known brands to your site. Scroll down to build a house, and see which bag belongs where.</p>
        <a className="btn" href="#stage-1">Start building</a>
      </header>
      {STAGES.map((s, i) => (
        <section key={s.title} id={`stage-${i + 1}`} className="step" data-stage={i} ref={(el) => { steps.current[i + 1] = el }}>
          <div className="panel">
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <p className="ask">{s.ask}</p>
            <div className="bags two">{s.bags.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </div>
        </section>
      ))}
    </div>
  )
}
