import { Fragment, useEffect, useMemo, useState } from 'react';
import api, { formatDate, getErrorMessage, money } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
// Next sensible step for each status (quick buttons)
const NEXT = { Pending: 'Confirmed', Confirmed: 'Shipped', Shipped: 'Delivered' };

export default function ManageOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState(null);

  const load = () => api.get('/orders').then((r) => setOrders(r.data)).catch((e) => toast(getErrorMessage(e), 'error')).finally(() => setLoading(false));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const filtered = useMemo(() => orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || o._id.toLowerCase().includes(q) || (o.customerDetails?.fullName || '').toLowerCase().includes(q) || (o.customerDetails?.phone || '').includes(q);
    return matchSearch && (status === 'All' || o.orderStatus === status);
  }), [orders, status, search]);

  const setOrderStatus = async (order, newStatus) => {
    if (newStatus === 'Cancelled' && !window.confirm('Cancel this order? Stock will be returned to inventory.')) return;
    try {
      await api.put(`/orders/${order._id}/status`, { status: newStatus });
      toast(`Order marked as ${newStatus}`);
      load();
    } catch (e) { toast(getErrorMessage(e), 'error'); }
  };

  return (
    <>
      <h1 className="h2">Manage orders</h1>
      <div className="filters">
        <input type="search" placeholder="Search by order ID, name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Mobile</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="8">Loading…</td></tr> :
              filtered.length === 0 ? <tr><td colSpan="8" className="muted">No orders found.</td></tr> :
              filtered.map((o) => {
                const final = o.orderStatus === 'Delivered' || o.orderStatus === 'Cancelled';
                return (
                  <Fragment key={o._id}>
                    <tr>
                      <td><button className="link-btn" onClick={() => setOpenId(openId === o._id ? null : o._id)}>#{o._id.slice(-8).toUpperCase()}</button></td>
                      <td>{o.customerDetails?.fullName}</td>
                      <td>{o.customerDetails?.phone}</td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td>{money(o.totalAmount)}</td>
                      <td>{o.paymentMethod}</td>
                      <td><StatusBadge status={o.orderStatus} /></td>
                      <td className="actions">
                        {final ? <span className="muted small">Final</span> : (
                          <>
                            <button className="btn btn-gold btn-sm" onClick={() => setOrderStatus(o, NEXT[o.orderStatus])}>
                              {o.orderStatus === 'Pending' ? 'Confirm' : o.orderStatus === 'Confirmed' ? 'Mark shipped' : 'Mark delivered'}
                            </button>
                            <select value="" onChange={(e) => e.target.value && setOrderStatus(o, e.target.value)} aria-label="Change status">
                              <option value="">Set status…</option>
                              {STATUSES.filter((s) => s !== o.orderStatus).map((s) => <option key={s}>{s}</option>)}
                            </select>
                          </>
                        )}
                      </td>
                    </tr>
                    {openId === o._id && (
                      <tr className="detail-row">
                        <td colSpan="8">
                          <div className="order-detail">
                            <div>
                              <h4>Delivery address</h4>
                              <p>{o.customerDetails.fullName}<br />{o.customerDetails.address}<br />{o.customerDetails.city}, {o.customerDetails.state} {o.customerDetails.pincode}<br />Mobile: {o.customerDetails.phone}</p>
                              {o.userId && <p className="muted small">Account: {o.userId.name} ({o.userId.email})</p>}
                            </div>
                            <div>
                              <h4>Ordered products</h4>
                              {o.items.map((it, i) => (
                                <div className="sum-row" key={i}>
                                  <span>{it.productName} <small className="muted">UK {it.selectedSize} × {it.quantity}</small></span>
                                  <span>{money(it.price * it.quantity)}</span>
                                </div>
                              ))}
                              <div className="sum-row total"><span>Total</span><span>{money(o.totalAmount)}</span></div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>
    </>
  );
}
