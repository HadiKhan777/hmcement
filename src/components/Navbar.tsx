'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useCart } from '@/context/CartContext'

export default function Navbar() {
  const { cart } = useCart()
  const bags = cart.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <nav className="top" aria-label="Main">
      <Link href="/" className="brand"><Image src="/favicon.png" alt="" width={30} height={30} />H&amp;M Company</Link>
      <Link href="/products" prefetch={false}>Cement</Link>
      <Link href="/track" prefetch={false}>Track order</Link>
      <Link href="/cart" prefetch={false}>Cart{bags > 0 && ` (${bags})`}</Link>
    </nav>
  )
}
