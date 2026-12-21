import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { generateInvoicePdf } from '@/lib/generateInvoice'

type Item = { name: string; quantity: number; price: number }

// The invoice for one order, built from the saved order. Anyone with the order number can download it, like the tracking page.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[A-Za-z0-9]{20}$/.test(id)) return new Response('Bad order number', { status: 400 })
  const o = (await getDoc(doc(db, 'orders', id))).data()
  if (!o) return new Response('No order with that number', { status: 404 })
  const details = (o.items as Item[]).map((i) => `${i.name} × ${i.quantity} = ₨${i.price}`).join('\n')
  const pdf = Buffer.from(await generateInvoicePdf(id, o.buyerName, o.phone, o.email, details, o.delivery), 'base64')
  return new Response(pdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="HM-invoice-${id}.pdf"`, 'Cache-Control': 'private, no-store' } })
}
