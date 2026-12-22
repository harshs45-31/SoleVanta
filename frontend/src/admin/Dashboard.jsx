import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { formatDate, getErrorMessage, money } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/dashboard').then((r) => setData(r.data)).catch((e) => setError(getErrorMessage(e)));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <div className="page-loader">Loading dashboard…</div>;

  const cards = [
    ['Total Sales', money(data.totalRevenue), 'Excludes cancelled orders'],
    ['Total Orders', data.totalOrders],
    ['Total Customers', data.totalCustomers],
    ['Total Products', data.totalProducts],
    ['Pending Orders', data.pendingOrders],
    ['Delivered Orders', data.deliveredOrders],
  ];

  return (
    <>
      <h1 className="h2">Dashboard</h1>
      <div className="stat-grid">
        {cards.map(([label, value, note]) => (
          <div className="stat" key={label}>
            <span className="stat-label">{label}</span>
            <span className="stat-value">{value}</span>
            {note && <span className="muted small">{note}</span>}
          </div>
        ))}
      </div>

      <div className="two-col">
        <section className="panel">
          <div className="panel-head"><h3>Recent orders</h3><Link to="/admin/orders">View all</Link></div>
          {data.recentOrders.length === 0 ? <p className="muted">No orders yet.</p> : (
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {data.recentOrders.map((o) => (
                  <tr key={o._id}>
                    <td>#{o._id.slice(-8).toUpperCase()}<div className="muted small">{formatDate(o.createdAt)}</div></td>
                    <td>{o.customerDetails?.fullName}</td>
                    <td>{money(o.totalAmount)}</td>
                    <td><StatusBadge status={o.orderStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><h3>Low stock</h3><Link to="/admin/products">Manage</Link></div>
          {data.lowStock.length === 0 ? <p className="muted">All products are well stocked.</p> : (
            <table className="table">
              <thead><tr><th>Product</th><th>Stock</th></tr></thead>
              <tbody>{data.lowStock.map((p) => <tr key={p._id}><td>{p.name}</td><td className={p.stock === 0 ? 'text-danger' : ''}>{p.stock}</td></tr>)}</tbody>
            </table>
          )}
        </section>
      </div>
    </>
  );
}
