import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage, imageUrl, money } from '../services/api';
import Modal from '../components/Modal';
import ShoeImage from '../components/ShoeImage';
import { useToast } from '../context/ToastContext';

const emptyForm = { name: '', description: '', category: '', price: '', stock: '', sizes: '6,7,8,9,10', isFeatured: false };

export default function ManageProducts() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [p, c] = await Promise.all([api.get('/products'), api.get('/categories')]);
      setProducts(p.data); setCategories(c.data);
    } catch (e) { toast(getErrorMessage(e), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const filtered = useMemo(() => products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) && (catFilter === 'All' || p.category === catFilter)
  ), [products, search, catFilter]);

  const openAdd = () => {
    setEditing(null); setForm({ ...emptyForm, category: categories[0]?.name || '' });
    setFile(null); setPreview(''); setError(''); setModal(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description, category: p.category, price: p.price, stock: p.stock, sizes: p.sizes.join(','), isFeatured: p.isFeatured });
    setFile(null); setPreview(p.image ? imageUrl(p.image) : ''); setError(''); setModal(true);
  };
  const onFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f); setPreview(URL.createObjectURL(f));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.category || form.price === '' || form.stock === '') return setError('Name, category, price and stock are required');
    if (Number(form.price) < 0 || Number(form.stock) < 0) return setError('Price and stock cannot be negative');
    if (!form.sizes.trim()) return setError('Enter at least one size, for example 6,7,8,9');

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append('image', file);

    setBusy(true); setError('');
    try {
      if (editing) await api.put(`/products/${editing._id}`, fd);
      else await api.post('/products', fd);
      toast(editing ? 'Product updated' : 'Product added');
      setModal(false); load();
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try { await api.delete(`/products/${p._id}`); toast('Product deleted'); load(); }
    catch (e) { toast(getErrorMessage(e), 'error'); }
  };

  return (
    <>
      <div className="page-head">
        <h1 className="h2">Manage products</h1>
        <button className="btn btn-dark" onClick={openAdd} disabled={categories.length === 0} title={categories.length === 0 ? 'Create a category first' : ''}>Add product</button>
      </div>

      <div className="filters">
        <input type="search" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All categories</option>
          {categories.map((c) => <option key={c._id}>{c.name}</option>)}
        </select>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Sizes</th><th>Actions</th></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan="7">Loading…</td></tr> :
              filtered.length === 0 ? <tr><td colSpan="7" className="muted">No products found.</td></tr> :
              filtered.map((p) => (
                <tr key={p._id}>
                  <td><div className="mini-thumb"><ShoeImage src={p.image} alt={p.name} /></div></td>
                  <td><strong>{p.name}</strong>{p.isFeatured && <span className="chip">Featured</span>}</td>
                  <td>{p.category}</td>
                  <td>{money(p.price)}</td>
                  <td className={p.stock <= 5 ? 'text-danger' : ''}>{p.stock}</td>
                  <td>{p.sizes.join(', ')}</td>
                  <td className="actions">
                    <button className="btn btn-outline-dark btn-sm" onClick={() => openEdit(p)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={editing ? 'Edit product' : 'Add product'} onClose={() => setModal(false)} wide>
          <form onSubmit={submit} className="form-grid" noValidate>
            {error && <div className="alert alert-error span-2" role="alert">{error}</div>}
            <label className="span-2">Product name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="span-2">Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label>Category
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {categories.map((c) => <option key={c._id}>{c.name}</option>)}
              </select>
            </label>
            <label>Price (₹)<input type="number" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label>
            <label>Stock quantity<input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label>
            <label>Available sizes (comma separated)<input value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} placeholder="6,7,8,9,10" /></label>
            <label className="span-2">Product image (jpg, png, webp · max 3 MB)<input type="file" accept="image/*" onChange={onFile} /></label>
            {preview && <div className="span-2 upload-preview"><img src={preview} alt="Preview" /></div>}
            <label className="check span-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Show on home page as featured</label>
            <div className="span-2 modal-actions">
              <button type="button" className="btn btn-outline-dark" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-dark" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
