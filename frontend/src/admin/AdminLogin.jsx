import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function AdminLogin() {
  const { adminLogin, user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && isAdmin) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return setError('Please enter email and password');
    setError(''); setBusy(true);
    try { await adminLogin(form.email, form.password); navigate('/admin', { replace: true }); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="admin-login">
      <form className="auth-card" onSubmit={submit} noValidate>
        <div className="brand brand-dark">SOLEVANTA</div>
        <h1>Admin login</h1>
        <p className="muted">Authorized store staff only.</p>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <button className="btn btn-dark btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Login to admin'}</button>
        <p className="auth-alt"><Link to="/">Back to store</Link></p>
      </form>
    </div>
  );
}
