import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage, money } from '../services/api';
import ShoeImage from '../components/ShoeImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { user, isAdmin } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [size, setSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api.get(`/products/${id}`)
      .then((r) => setProduct(r.data))
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="page-loader">Loading…</div>;
  if (error || !product) return <div className="container section"><div className="alert alert-error">{error || 'Product not found'}</div><Link to="/products">Back to shop</Link></div>;

  const out = product.stock < 1;

  const handleAdd = async (goToCart = false) => {
    if (!user) { toast('Please login to add items to your cart', 'error'); navigate('/login', { state: { from: location.pathname } }); return; }
    if (isAdmin) { toast('Admins cannot shop. Use a customer account.', 'error'); return; }
    if (!size) { toast('Please select a size first', 'error'); return; }
    setAdding(true);
    try {
      await addToCart(product._id, size, qty);
      toast('Added to cart');
      if (goToCart) navigate('/cart');
    } catch (e) { toast(getErrorMessage(e), 'error'); }
    finally { setAdding(false); }
  };

  return (
    <div className="container section">
      <p className="crumbs"><Link to="/products">Shop</Link> / <Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link></p>
      <div className="detail">
        <div className="detail-media"><ShoeImage src={product.image} alt={product.name} /></div>
        <div className="detail-info">
          <span className="product-cat">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="detail-price">{money(product.price)}</div>
          <p className="detail-desc">{product.description || 'No description available.'}</p>

          <div className="field-label">Select size (UK)</div>
          <div className="size-grid">
            {product.sizes.map((s) => (
              <button key={s} type="button" className={`size-btn ${size === s ? 'active' : ''}`} onClick={() => setSize(s)} disabled={out}>{s}</button>
            ))}
          </div>

          <div className="stock-line">{out ? <span className="text-danger">Out of stock</span> : <span>{product.stock} pair(s) in stock</span>}</div>

          <div className="qty-row">
            <div className="qty">
              <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty(Math.min(product.stock, qty + 1))} aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div className="detail-actions">
            <button className="btn btn-dark" disabled={out || adding} onClick={() => handleAdd(false)}>{adding ? 'Adding…' : 'Add to cart'}</button>
            <button className="btn btn-gold" disabled={out || adding} onClick={() => handleAdd(true)}>Buy now</button>
          </div>
        </div>
      </div>
    </div>
  );
}
