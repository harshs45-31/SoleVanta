import { useEffect, useState } from 'react';
import api, { formatDate, getErrorMessage, money } from '../services/api';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

export default function ManageCustomers() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Search is done by the backend (name or email), after a short pause in typing
  useEffect(() => {
    const t = setTimeout(() => {
      api.get('/users', { params: { search: search.trim() } })
        .then((r) => setUsers(r.data))
        .catch((e) => toast(getErrorMessage(e), 'error'))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [search]);

  const view = async (id) => {
    setDetailLoading(true); setSelected({ loading: true });
    try { const { data } = await api.get(`/users/${id}`); setSelected(data); }
    catch (e) { toast(getErrorMessage(e), 'error'); setSelected(null); }
    finally { setDetailLoading(false); }
  };

  return (
    <>
      <h1 className="h2">Manage customers</h1>
      <div className="filters"><input type="search" placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} /></div>

      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Registered</th><th>Orders</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="6">Loading…</td></tr> :
              users.length === 0 ? <tr><td colSpan="6" className="muted">No customers found.</td></tr> :
              users.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>{u.phone}</td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td>{u.totalOrders}</td>
                  <td className="actions"><button className="btn btn-outline-dark btn-sm" onClick={() => view(u._id)}>View history</button></td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <Modal title="Customer details" onClose={() => setSelected(null)} wide>
          {detailLoading || selected.loading ? <p>Loading…</p> : (
            <>
              <dl className="kv">
                <div><dt>Name</dt><dd>{selected.name}</dd></div>
                <div><dt>Email</dt><dd>{selected.email}</dd></div>
                <div><dt>Mobile</dt><dd>{selected.phone}</dd></div>
                <div><dt>Registered</dt><dd>{formatDate(selected.createdAt)}</dd></div>
                <div><dt>Total orders</dt><dd>{selected.totalOrders}</dd></div>
              </dl>
              <h4>Order history</h4>
              {selected.orders.length === 0 ? <p className="muted">This customer has not placed any orders.</p> : (
                <table className="table">
                  <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {selected.orders.map((o) => (
                      <tr key={o._id}>
                        <td>#{o._id.slice(-8).toUpperCase()}</td>
                        <td>{formatDate(o.createdAt)}</td>
                        <td>{o.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}</td>
                        <td>{money(o.totalAmount)}</td>
                        <td><StatusBadge status={o.orderStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
