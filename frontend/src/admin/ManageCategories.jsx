import { useEffect, useState } from 'react';
import api, { formatDate, getErrorMessage } from '../services/api';
import Modal from '../components/Modal';
import { useToast } from '../context/ToastContext';

export default function ManageCategories() {
  const toast = useToast();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/categories').then((r) => setCats(r.data)).catch((e) => toast(getErrorMessage(e), 'error')).finally(() => setLoading(false));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const openAdd = () => { setEditing(null); setForm({ name: '', description: '' }); setError(''); setModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ name: c.name, description: c.description }); setError(''); setModal(true); };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Category name is required');
    setBusy(true); setError('');
    try {
      if (editing) await api.put(`/categories/${editing._id}`, form);
      else await api.post('/categories', form);
      toast(editing ? 'Category updated' : 'Category added');
      setModal(false); load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try { await api.delete(`/categories/${c._id}`); toast('Category deleted'); load(); }
    catch (e) { toast(getErrorMessage(e), 'error'); }
  };

  return (
    <>
      <div className="page-head">
        <h1 className="h2">Manage categories</h1>
        <button className="btn btn-dark" onClick={openAdd}>Add category</button>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Description</th><th>Products</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="5">Loading…</td></tr> :
              cats.length === 0 ? <tr><td colSpan="5" className="muted">No categories yet.</td></tr> :
              cats.map((c) => (
                <tr key={c._id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.description || '-'}</td>
                  <td>{c.productCount}</td>
                  <td>{formatDate(c.createdAt)}</td>
                  <td className="actions">
                    <button className="btn btn-outline-dark btn-sm" onClick={() => openEdit(c)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(c)} disabled={c.productCount > 0} title={c.productCount > 0 ? 'In use by products' : ''}>Delete</button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={editing ? 'Edit category' : 'Add category'} onClose={() => setModal(false)}>
          <form onSubmit={submit} className="stack" noValidate>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline-dark" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
