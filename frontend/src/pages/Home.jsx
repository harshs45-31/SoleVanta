import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import ShoeImage from '../components/ShoeImage';

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/products', { params: { featured: true, limit: 4 } }),
      api.get('/products', { params: { limit: 8 } }),
      api.get('/categories'),
    ])
      .then(([f, l, c]) => { setFeatured(f.data); setLatest(l.data); setCategories(c.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const heroShoe = featured[0] || latest[0];

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>Step into<br />your style.</h1>
            <p>Sneakers, formals, runners and sandals, picked for the way you move. Pay when it reaches your door.</p>
            <div className="hero-actions">
              <Link to="/products" className="btn btn-gold">Shop footwear</Link>
              <Link to="/products?sort=price_asc" className="btn btn-outline-light">Lowest price first</Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-disc" />
            {heroShoe && (
              <Link to={`/products/${heroShoe._id}`} className="hero-shoe">
                <ShoeImage src={heroShoe.image} alt={heroShoe.name} />
                <span>{heroShoe.name}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head"><h2>Shop by category</h2></div>
        <div className="cat-grid">
          {categories.map((c) => (
            <Link key={c._id} to={`/products?category=${encodeURIComponent(c.name)}`} className="cat-tile">
              <strong>{c.name}</strong>
              <span>{c.productCount} {c.productCount === 1 ? 'style' : 'styles'}</span>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="container section">
          <div className="section-head"><h2>Featured footwear</h2><Link to="/products">See all</Link></div>
          <div className="product-grid">{featured.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        </section>
      )}

      <section className="container section">
        <div className="section-head"><h2>Latest products</h2><Link to="/products">See all</Link></div>
        {loading ? <p className="muted">Loading products…</p> :
          latest.length === 0 ? <p className="muted">No products yet. Run <code>npm run seed</code> in the backend folder or add products from the Admin Panel.</p> :
          <div className="product-grid">{latest.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
      </section>
    </>
  );
}
