import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div className="brand">SOLEVANTA</div>
          <p className="footer-tag">Step into your style.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <Link to="/products">All footwear</Link>
          <Link to="/products?category=Sneakers">Sneakers</Link>
          <Link to="/products?category=Formal%20Shoes">Formal Shoes</Link>
        </div>
        <div>
          <h4>Account</h4>
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
          <Link to="/my-orders">My Orders</Link>
        </div>
        <div>
          <h4>Store</h4>
          <Link to="/admin/login">Admin login</Link>
          <span>Cash on Delivery available</span>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} SOLEVANTA. MCA Full Stack Web Development project.</div>
    </footer>
  );
}
