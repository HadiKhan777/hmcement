import Link from 'next/link'
import HouseStory from '@/components/HouseStory'

export default function HomePage() {
  return (
    <main>
      <HouseStory />
      <section className="after">
        <h2>From order to site</h2>
        <ol>
          <li><b>Choose your bags.</b> Prices are per 50 kg bag. Delivery is Rs 25 a bag, and free from 100 bags.</li>
          <li><b>Pay by bank transfer.</b> Upload a photo of the receipt at checkout.</li>
          <li><b>We check the payment, then deliver.</b> Follow the order with your email or order number.</li>
        </ol>
        <p className="row"><Link className="btn" href="/products">See all cement</Link><a className="btn plain" href="https://wa.me/923004013971">Ask us on WhatsApp</a></p>
      </section>
    </main>
  )
}
