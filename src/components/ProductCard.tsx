'use client'

import Image from 'next/image'
import { useState } from 'react'
import { useCart } from '@/context/CartContext'
import type { Product } from '@/lib/products'

export default function ProductCard({ product }: { product: Product }) {
  const { cart, addToCart, removeFromCart } = useCart()
  const [text, setText] = useState('1')
  const quantity = Math.max(1, Math.floor(Number(text)) || 1)
  const inCart = cart.some((item) => item.id === product.id)
  const id = `bags-${product.id}`

  return (
    <article className="bag">
      <div className="bag-photo">
        <Image src={product.image} alt="" width={220} height={260} />
      </div>
      <h3>{product.name}</h3>
      <p className="price">Rs {product.basePrice.toLocaleString('en-PK')} a bag</p>
      <div className="bag-buy">
        <label htmlFor={id}>50 kg bags</label>
        <input id={id} type="number" min={1} value={text} disabled={inCart} onChange={(e) => setText(e.target.value)} onBlur={() => setText(String(quantity))} />
        {inCart ? (
          <button type="button" className="btn plain" onClick={() => removeFromCart(product.id)}>Remove</button>
        ) : (
          <button type="button" className="btn" onClick={() => addToCart({ id: product.id, name: product.name, quantity, price: quantity * product.basePrice })}>Add to cart</button>
        )}
      </div>
    </article>
  )
}
