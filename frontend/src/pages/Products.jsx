import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'All';
  const sort = params.get('sort') || 'newest';
  const urlSearch = params.get('search') || '';

  const [searchText, setSearchText] = useState(urlSearch);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'All' || value === 'newest') next.delete(key); else next.set(key, value);
    setParams(next, { replace: true });
  };

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data)).catch(() => {}); }, []);

  // Wait 350ms after typing stops before searching
  useEffect(() => {
    const t = setTimeout(() => { if (searchText !== urlSearch) setParam('search', searchText.trim()); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [searchText]);

  useEffect(() => {
    setLoading(true);
    api.get('/products', { params: { search: urlSearch, category, sort } })
      .then((r) => { setProducts(r.data); setError(''); })
      .catch(() => setError('Could not load products. Check that the backend is running.'))
      .finally(() => setLoading(false));
  }, [urlSearch, category, sort]);

  return (
    <div className="container section">
      <div className="section-head"><h1 className="h2">Footwear</h1><span className="muted">{products.length} result(s)</span></div>

      <div className="filters">
        <input type="search" placeholder="Search shoes by name" value={searchText} onChange={(e) => setSearchText(e.target.value)} aria-label="Search products" />
        <select value={category} onChange={(e) => setParam('category', e.target.value)} aria-label="Filter by category">
          <option value="All">All categories</option>
          {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        <select value={sort} onChange={(e) => setParam('sort', e.target.value)} aria-label="Sort products">
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading ? <p className="muted">Loading…</p> :
        products.length === 0 ? <div className="empty"><h3>No shoes found</h3><p>Try a different search or category.</p></div> :
        <div className="product-grid">{products.map((p) => <ProductCard key={p._id} product={p} />)}</div>}
    </div>
  );
}
