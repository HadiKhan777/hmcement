import { Resend } from 'resend'
import { NextResponse } from 'next/server'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { products } from '@/lib/products'
import { generateInvoicePdf } from '@/lib/generateInvoice'

const resend = new Resend(process.env.RESEND_API_KEY)
const safe = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
type Item = { id: number; name: string; quantity: number; price: number }

// Sends the emails for an order that was just placed. Everything comes from the saved order, never from the request,
// so this can't be used to send other mail, and only for 15 minutes after the order.
export async function POST(req: Request) {
  const { orderId } = await req.json().catch(() => ({}))
  if (typeof orderId !== 'string' || !/^[A-Za-z0-9]{20}$/.test(orderId)) return NextResponse.json({ error: 'Bad order number' }, { status: 400 })
  try {
    const snap = await getDoc(doc(db, 'orders', orderId))
    const o = snap.data()
    if (!o || o.status !== 'pending' || Date.now() - o.createdAt.toMillis() > 15 * 60000) return NextResponse.json({ error: 'No new order with that number' }, { status: 404 })
    const items = o.items as Item[]
    // the browser works out the prices; check them against the price list so a changed price is caught
    const real = items.reduce((sum, i) => sum + (products.find((p) => p.id === i.id)?.basePrice ?? NaN) * i.quantity, 0)
    const bags = items.reduce((sum, i) => sum + i.quantity, 0), delivery = bags >= 100 ? 0 : bags * 25
    const priceOk = real === o.total && delivery === o.delivery && o.grandTotal === real + delivery
    const orderDetails = items.map((i) => `${i.name} × ${i.quantity} = ₨${i.price}`).join('\n') + `\n\nDelivery: ₨${o.delivery}\nTotal: ₨${o.grandTotal}`
    const invoice = { filename: `invoice-${orderId}.pdf`, content: await generateInvoicePdf(orderId, o.buyerName, o.phone, o.email, orderDetails, o.delivery), contentType: 'application/pdf' }

    await resend.emails.send({
      from: 'orders@hmcement.com',
      to: o.email,
      subject: 'Your Order with H&M Cement',
      html: `
        <p>Hi ${safe(o.buyerName)},</p>
        <p>Thank you for your order. Here is your invoice and summary:</p>
        <pre style="background:#f4f4f4;padding:10px;border-radius:5px;">${safe(orderDetails)}</pre>
        <p>We will verify your payment and deliver your order soon.</p>
        <p>For questions, contact us at 0300-4013971.</p>
        <p>Regards,<br/>H&M Cement Team</p>
      `,
      attachments: [invoice],
    })
    await resend.emails.send({
      from: 'orders@hmcement.com',
      to: 'hadikhan2003@gmail.com',
      subject: priceOk ? '📦 New Cement Order Received!' : '⚠️ New order: prices do not match the price list',
      html: `
        <p><strong>New order received:</strong></p>
        ${priceOk ? '' : `<p style="color:#b00"><strong>Check before delivering:</strong> the order says ₨${safe(o.grandTotal)}, the price list gives ₨${safe(real + delivery)}.</p>`}
        <ul>
          <li><strong>Name:</strong> ${safe(o.buyerName)}</li>
          <li><strong>Email:</strong> ${safe(o.email)}</li>
          <li><strong>Phone:</strong> ${safe(o.phone)}</li>
          <li><strong>Address:</strong> ${safe(o.address)}</li>
          <li><strong>Order ID:</strong> ${safe(orderId)}</li>
          <li><strong>Payment screenshot:</strong> ${safe(o.screenshot)}</li>
        </ul>
        <pre style="background:#f4f4f4;padding:10px;border-radius:5px;">${safe(orderDetails)}</pre>
      `,
      attachments: [invoice],
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Email send error:', error)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }
}
