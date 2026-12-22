import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('solevanta_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // On first load, confirm the stored token is still valid
  useEffect(() => {
    const token = localStorage.getItem('solevanta_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me')
      .then((res) => { setUser(res.data.user); localStorage.setItem('solevanta_user', JSON.stringify(res.data.user)); })
      .catch(() => logout())
      .finally(() => setLoading(false));
    // eslint-disable-next-line
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('solevanta_token', data.token);
    localStorage.setItem('solevanta_user', JSON.stringify(data.user));
    setUser(data.user);
  };

  const register = async (form) => { const { data } = await api.post('/auth/register', form); saveSession(data); return data; };
  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); saveSession(data); return data; };
  const adminLogin = async (email, password) => { const { data } = await api.post('/auth/admin-login', { email, password }); saveSession(data); return data; };

  function logout() {
    localStorage.removeItem('solevanta_token');
    localStorage.removeItem('solevanta_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, register, login, adminLogin, logout, isAdmin: user?.role === 'admin', isCustomer: user?.role === 'customer' }}>
      {children}
    </AuthContext.Provider>
  );
}
