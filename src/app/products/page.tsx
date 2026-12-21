import ProductCard from '@/components/ProductCard'
import { products } from '@/lib/products'

const brands = [...new Set(products.map((p) => p.brand))]

export default function ProductsPage() {
  return (
    <main className="shop">
      <h1>All cement</h1>
      <p>Delivery is Rs 25 a bag, and free from 100 bags.</p>
      {brands.map((brand) => (
        <section key={brand}>
          <h2>{brand}</h2>
          <div className="bags">
            {products.filter((p) => p.brand === brand).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      ))}
    </main>
  )
}
