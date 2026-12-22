import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { formatDate, getErrorMessage, money } from '../services/api';
import ShoeImage from '../components/ShoeImage';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = () =>
    api.get('/orders/my-orders').then((r) => setOrders(r.data)).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const cancel = async (id) => {
    if (!window.confirm('Cancel this order?')) return;
    try { await api.put(`/orders/${id}/cancel`); toast('Order cancelled'); load(); }
    catch (e) { toast(getErrorMessage(e), 'error'); }
  };

  if (loading) return <div className="page-loader">Loading your orders…</div>;

  return (
    <div className="container section">
      <h1 className="h2">My orders</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {orders.length === 0 ? (
        <div className="empty"><h3>No orders yet</h3><p>Your orders will appear here once you place one.</p><Link to="/products" className="btn btn-dark">Start shopping</Link></div>
      ) : (
        <div className="orders">
          {orders.map((o) => (
            <article className="order-card" key={o._id}>
              <header className="order-head">
                <div><span className="muted small">Order ID</span><strong>#{o._id.slice(-8).toUpperCase()}</strong></div>
                <div><span className="muted small">Placed on</span><strong>{formatDate(o.createdAt)}</strong></div>
                <div><span className="muted small">Total</span><strong>{money(o.totalAmount)}</strong></div>
                <div><span className="muted small">Payment</span><strong>{o.paymentMethod === 'COD' ? 'Cash on Delivery' : o.paymentMethod}</strong></div>
                <StatusBadge status={o.orderStatus} />
              </header>
              <div className="order-items">
                {o.items.map((it, idx) => (
                  <div className="order-item" key={idx}>
                    <div className="order-thumb"><ShoeImage src={it.productImage} alt={it.productName} /></div>
                    <div className="grow"><strong>{it.productName}</strong><div className="muted small">Size UK {it.selectedSize} · Qty {it.quantity}</div></div>
                    <div>{money(it.price * it.quantity)}</div>
                  </div>
                ))}
              </div>
              <footer className="order-foot">
                <span className="muted small">Deliver to: {o.customerDetails.address}, {o.customerDetails.city}, {o.customerDetails.state} {o.customerDetails.pincode}</span>
                {o.orderStatus === 'Pending' && <button className="btn btn-outline-dark btn-sm" onClick={() => cancel(o._id)}>Cancel order</button>}
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
