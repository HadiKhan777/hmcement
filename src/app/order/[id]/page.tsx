'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

type Order = { buyerName: string; phone: string; address: string; items: { name: string; quantity: number; price: number }[]; delivery: number; grandTotal: number; status: string }

// Where checkout lands: the order number, the invoice, and one tap to tell H&M on WhatsApp.
export default function OrderPage() {
  const { id } = useParams<{ id: string }>()
  const [order, setOrder] = useState<Order | null | undefined>(undefined)

  useEffect(() => {
    if (!/^[A-Za-z0-9]{20}$/.test(id)) return setOrder(null)
    getDoc(doc(db, 'orders', id)).then((s) => setOrder(s.exists() ? (s.data() as Order) : null)).catch(() => setOrder(null))
  }, [id])

  if (order === undefined) return <main className="min-h-screen py-12 px-6 max-w-xl mx-auto">Loading your order…</main>
  if (order === null) return <main className="min-h-screen py-12 px-6 max-w-xl mx-auto">We could not find an order with this number. Please message us on WhatsApp at 0300-4013971.</main>

  const lines = order.items.map((i) => `${i.name} × ${i.quantity} = Rs ${i.price.toLocaleString('en-PK')}`)
  const message = [`Assalam o Alaikum, I placed an order on hmcement.vercel.app.`, `Order number: ${id}`, `Name: ${order.buyerName}`, `Phone: ${order.phone}`, `Address: ${order.address}`, '', ...lines, `Delivery: Rs ${order.delivery.toLocaleString('en-PK')}`, `Total: Rs ${order.grandTotal.toLocaleString('en-PK')}`, '', 'I have uploaded my payment screenshot.'].join('\n')

  return (
    <main className="min-h-screen py-12 px-6 max-w-xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">Order received</h1>
      <p>Thank you, {order.buyerName}. We will check your payment and call you about delivery.</p>
      <div className="bg-gray-100 p-5 rounded-xl space-y-1 text-sm">
        <p className="text-gray-600">Your order number</p>
        <p className="font-mono text-lg break-all select-all">{id}</p>
        <p className="text-gray-600 pt-2">Keep it to track your order.</p>
      </div>
      <ul className="text-sm space-y-1">
        {lines.map((l) => <li key={l}>{l}</li>)}
        <li>Delivery: Rs {order.delivery.toLocaleString('en-PK')}</li>
        <li className="font-semibold">Total: Rs {order.grandTotal.toLocaleString('en-PK')}</li>
      </ul>
      <a className="block text-center bg-[#1f7a4d] text-white px-6 py-3 rounded font-semibold" href={`https://wa.me/923004013971?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">Send this order to H&amp;M on WhatsApp</a>
      <a className="block text-center border border-[#1f1f1f] px-6 py-3 rounded" href={`/api/invoice/${id}`}>Download your invoice (PDF)</a>
    </main>
  )
}
