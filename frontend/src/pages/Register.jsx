import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const validate = () => {
    if (Object.values(form).some((v) => !v.trim())) return 'All fields are required';
    if (form.name.trim().length < 2) return 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return 'Enter a valid email address';
    if (!/^[6-9]\d{9}$/.test(form.phone)) return 'Enter a valid 10-digit mobile number';
    if (form.password.length < 6) return 'Password must be at least 6 characters';
    if (form.password !== form.confirmPassword) return 'Passwords do not match';
    return '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validate();
    if (v) return setError(v);
    setError(''); setBusy(true);
    try {
      await register(form);
      toast('Registration successful. Welcome to Solevanta!');
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={submit} noValidate>
        <h1>Create account</h1>
        <p className="muted">Register to save your cart and track orders.</p>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <label>Full name<input value={form.name} onChange={set('name')} autoComplete="name" /></label>
        <label>Email address<input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Mobile number<input inputMode="numeric" maxLength={10} value={form.phone} onChange={set('phone')} autoComplete="tel" /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></label>
        <label>Confirm password<input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} autoComplete="new-password" /></label>
        <button className="btn btn-dark btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Register'}</button>
        <p className="auth-alt">Already registered? <Link to="/login" state={location.state}>Login</Link></p>
      </form>
    </div>
  );
}
