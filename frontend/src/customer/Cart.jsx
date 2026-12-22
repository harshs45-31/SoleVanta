import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage, money } from '../services/api';
import ShoeImage from '../components/ShoeImage';

export default function Cart() {
  const { cart, cartLoading, updateQuantity, removeItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);

  const change = async (item, qty) => {
    if (qty < 1) return;
    setBusyId(item._id);
    try { await updateQuantity(item._id, qty); } catch (e) { toast(getErrorMessage(e), 'error'); }
    finally { setBusyId(null); }
  };
  const remove = async (item) => {
    setBusyId(item._id);
    try { await removeItem(item._id); toast('Item removed'); } catch (e) { toast(getErrorMessage(e), 'error'); }
    finally { setBusyId(null); }
  };

  if (cartLoading && cart.items.length === 0) return <div className="page-loader">Loading your cart…</div>;

  if (cart.items.length === 0) {
    return (
      <div className="container section empty">
        <h1>Your cart is empty</h1>
        <p>Pick a pair you like and it will wait here.</p>
        <Link to="/products" className="btn btn-dark">Browse footwear</Link>
      </div>
    );
  }

  const stockIssue = cart.items.some((i) => i.quantity > i.stock);

  return (
    <div className="container section">
      <h1 className="h2">Your cart</h1>
      <div className="cart-layout">
        <div className="cart-list">
          {cart.items.map((item) => (
            <div className="cart-item" key={item._id}>
              <Link to={`/products/${item.productId}`} className="cart-thumb"><ShoeImage src={item.image} alt={item.name} /></Link>
              <div className="cart-info">
                <Link to={`/products/${item.productId}`} className="cart-name">{item.name}</Link>
                <div className="muted">Size UK {item.selectedSize} · {money(item.price)} each</div>
                {item.quantity > item.stock && <div className="text-danger small">Only {item.stock} in stock now. Reduce the quantity.</div>}
                <button className="link-btn" onClick={() => remove(item)} disabled={busyId === item._id}>Remove</button>
              </div>
              <div className="qty">
                <button onClick={() => change(item, item.quantity - 1)} disabled={busyId === item._id || item.quantity <= 1} aria-label="Decrease quantity">−</button>
                <span>{item.quantity}</span>
                <button onClick={() => change(item, item.quantity + 1)} disabled={busyId === item._id || item.quantity >= item.stock} aria-label="Increase quantity">+</button>
              </div>
              <div className="cart-sub">{money(item.subtotal)}</div>
            </div>
          ))}
        </div>

        <aside className="summary">
          <h3>Order summary</h3>
          <div className="sum-row"><span>Items</span><span>{cart.totalItems}</span></div>
          <div className="sum-row"><span>Delivery</span><span>Free</span></div>
          <div className="sum-row total"><span>Total</span><span>{money(cart.totalAmount)}</span></div>
          <button className="btn btn-gold btn-block" disabled={stockIssue} onClick={() => navigate('/checkout')}>Proceed to checkout</button>
          <Link to="/products" className="summary-link">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
