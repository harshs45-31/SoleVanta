import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { getErrorMessage, money } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, refreshCart, cartLoading } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({ fullName: user?.name || '', phone: user?.phone || '', address: '', city: '', state: '', pincode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (cartLoading) return <div className="page-loader">Loading…</div>;
  if (cart.items.length === 0) return <Navigate to="/cart" replace />;

  const validate = () => {
    if (Object.values(form).some((v) => !v.trim())) return 'Please fill all delivery details';
    if (!/^[6-9]\d{9}$/.test(form.phone)) return 'Enter a valid 10-digit mobile number';
    if (form.address.trim().length < 5) return 'Please enter a complete delivery address';
    if (!/^\d{6}$/.test(form.pincode)) return 'Pincode must be 6 digits';
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validate();
    if (v) return setError(v);
    setError(''); setBusy(true);
    try {
      const { data } = await api.post('/orders', { ...form, paymentMethod: 'COD' });
      navigate('/order-success', { state: { order: data.order }, replace: true });
      refreshCart(); // cart is now empty in MongoDB; update the navbar badge
    } catch (err) {
      setError(getErrorMessage(err));
      toast(getErrorMessage(err), 'error');
      refreshCart();
    } finally { setBusy(false); }
  };

  return (
    <div className="container section">
      <h1 className="h2">Checkout</h1>
      <div className="cart-layout">
        <form className="form-card" onSubmit={submit} noValidate>
          <h3>Delivery details</h3>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <div className="form-grid">
            <label>Full name<input value={form.fullName} onChange={set('fullName')} /></label>
            <label>Mobile number<input inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} /></label>
            <label className="span-2">Delivery address<textarea rows={3} value={form.address} onChange={set('address')} placeholder="House no., street, area" /></label>
            <label>City<input value={form.city} onChange={set('city')} /></label>
            <label>State<input value={form.state} onChange={set('state')} /></label>
            <label>Pincode<input inputMode="numeric" maxLength={6} value={form.pincode} onChange={set('pincode')} /></label>
          </div>

          <h3>Payment</h3>
          <label className="radio-card"><input type="radio" checked readOnly /> <span><strong>Cash on Delivery (COD)</strong><br /><small>Pay in cash when your order arrives.</small></span></label>

          <button className="btn btn-gold btn-block" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${money(cart.totalAmount)}`}</button>
        </form>

        <aside className="summary">
          <h3>Your items</h3>
          {cart.items.map((i) => (
            <div className="sum-row" key={i._id}>
              <span>{i.name} <small className="muted">(UK {i.selectedSize}) × {i.quantity}</small></span>
              <span>{money(i.subtotal)}</span>
            </div>
          ))}
          <div className="sum-row total"><span>Total</span><span>{money(cart.totalAmount)}</span></div>
          <p className="muted small">The final amount is confirmed by our server using the latest prices.</p>
          <Link to="/cart" className="summary-link">Edit cart</Link>
        </aside>
      </div>
    </div>
  );
}
