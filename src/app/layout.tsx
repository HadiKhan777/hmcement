// src/app/layout.tsx

import type { Metadata } from 'next'
import { Bricolage_Grotesque, Figtree } from 'next/font/google'
import './globals.css'
import { CartProvider } from '@/context/CartContext'
import Navbar from '@/components/Navbar' // ✅ Make sure this path is correct
import Footer from '@/components/Footer'
import Link from 'next/link'
import { FaWhatsapp } from 'react-icons/fa'

const display = Bricolage_Grotesque({
  variable: '--font-display',
  subsets: ['latin'],
})

const text = Figtree({
  variable: '--font-text',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'H&M Company: cement delivered to your site in Pakistan',
  description: 'Lucky, Bestway, Maple Leaf, DG, Kohat and more, delivered to your site. See which cement belongs in the foundation, frame, walls and finish.',
   icons: {
    icon: '/favicon.png', 
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${text.variable} antialiased`}>
        <CartProvider>
          <Navbar /> {/* ✅ Now your header with links will always show */}
          {children}
          <Footer />
          {/* ✅ Floating WhatsApp Button */}
          <Link
            href="https://wa.me/923004013971"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Message us on WhatsApp"
            className="fixed bottom-6 right-6 bg-[#1f7a4d] hover:bg-[#17613c] text-white p-4 rounded-full z-50"
          >
            <FaWhatsapp size={28} />
          </Link>
        </CartProvider>
      </body>
    </html>
  )
}
