import { Link } from 'react-router-dom';
import ShoeImage from './ShoeImage';
import { money } from '../services/api';

export default function ProductCard({ product }) {
  const out = product.stock < 1;
  return (
    <Link to={`/products/${product._id}`} className="product-card">
      <div className="product-media">
        <ShoeImage src={product.image} alt={product.name} />
        {out && <span className="tag tag-out">Out of stock</span>}
        {!out && product.stock <= 5 && <span className="tag tag-low">Only {product.stock} left</span>}
      </div>
      <div className="product-body">
        <span className="product-cat">{product.category}</span>
        <h3>{product.name}</h3>
        <div className="product-price">{money(product.price)}</div>
      </div>
    </Link>
  );
}
