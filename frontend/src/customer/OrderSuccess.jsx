import { Link, Navigate, useLocation } from 'react-router-dom';
import { formatDate, money } from '../services/api';

export default function OrderSuccess() {
  const { state } = useLocation();
  const order = state?.order;
  if (!order) return <Navigate to="/my-orders" replace />;

  return (
    <div className="container section">
      <div className="success-card">
        <div className="success-mark" aria-hidden="true">✓</div>
        <h1>Order placed</h1>
        <p>Thank you, {order.customerDetails.fullName}. Your order is saved and waiting for confirmation.</p>
        <dl className="kv">
          <div><dt>Order ID</dt><dd>#{order._id.slice(-8).toUpperCase()}</dd></div>
          <div><dt>Date</dt><dd>{formatDate(order.createdAt)}</dd></div>
          <div><dt>Total</dt><dd>{money(order.totalAmount)}</dd></div>
          <div><dt>Payment</dt><dd>Cash on Delivery</dd></div>
          <div><dt>Status</dt><dd>{order.orderStatus}</dd></div>
          <div className="span-2"><dt>Deliver to</dt><dd>{order.customerDetails.address}, {order.customerDetails.city}, {order.customerDetails.state} {order.customerDetails.pincode}</dd></div>
        </dl>
        <div className="detail-actions center">
          <Link to="/my-orders" className="btn btn-dark">View my orders</Link>
          <Link to="/products" className="btn btn-outline-dark">Keep shopping</Link>
        </div>
      </div>
    </div>
  );
}
