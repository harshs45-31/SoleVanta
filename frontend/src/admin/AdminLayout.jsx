import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  ['/admin', 'Dashboard', true],
  ['/admin/products', 'Manage Products'],
  ['/admin/categories', 'Manage Categories'],
  ['/admin/orders', 'Manage Orders'],
  ['/admin/customers', 'Manage Customers'],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  return (
    <div className="admin-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">SOLEVANTA</div>
        <div className="sidebar-sub">Admin panel</div>
        <nav>
          {links.map(([to, label, end]) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}>{label}</NavLink>
          ))}
          <button className="sidebar-logout" onClick={handleLogout}>Logout</button>
        </nav>
      </aside>
      <div className="admin-main">
        <div className="admin-top">
          <button className="btn btn-outline-dark btn-sm admin-menu-btn" onClick={() => setOpen(!open)}>Menu</button>
          <span className="muted">Signed in as <strong>{user?.name}</strong></span>
        </div>
        <div className="admin-content"><Outlet /></div>
      </div>
    </div>
  );
}
