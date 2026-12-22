const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');

const STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

// POST /api/orders   body: { fullName, phone, address, city, state, pincode, paymentMethod }
exports.placeOrder = async (req, res, next) => {
  const reserved = []; // stock we already reduced (so we can roll back on failure)
  try {
    const { fullName, phone, address, city, state, pincode } = req.body;

    // 1. Validate address
    if (!fullName || !phone || !address || !city || !state || !pincode)
      return res.status(400).json({ message: 'Please fill all delivery details' });
    if (!/^[6-9]\d{9}$/.test(phone))
      return res.status(400).json({ message: 'Enter a valid 10-digit mobile number' });
    if (!/^\d{6}$/.test(pincode))
      return res.status(400).json({ message: 'Pincode must be 6 digits' });
    if (address.trim().length < 5)
      return res.status(400).json({ message: 'Please enter a complete delivery address' });

    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart || cart.items.length === 0) return res.status(400).json({ message: 'Your cart is empty' });

    // 2 + 3. Fetch latest prices from MongoDB and check stock
    const orderItems = [];
    let totalAmount = 0; // 4. calculated on the backend
    const needed = {};   // total quantity needed per product (same shoe, different sizes)
    for (const item of cart.items) {
      const id = item.productId.toString();
      needed[id] = (needed[id] || 0) + item.quantity;
    }

    for (const item of cart.items) {
      const product = await Product.findById(item.productId);
      if (!product) return res.status(400).json({ message: 'A product in your cart is no longer available. Please remove it.' });
      if (needed[product._id.toString()] > product.stock)
        return res.status(400).json({ message: `Not enough stock for "${product.name}". Only ${product.stock} left.` });
      orderItems.push({
        productId: product._id,
        productName: product.name,
        productImage: product.image,
        price: product.price,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
      });
      totalAmount += product.price * item.quantity;
    }

    // 7. Reduce stock safely (condition stock >= qty prevents overselling)
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        for (const r of reserved) await Product.findByIdAndUpdate(r.productId, { $inc: { stock: r.quantity } });
        return res.status(400).json({ message: `"${item.productName}" just went out of stock. Please review your cart.` });
      }
      reserved.push({ productId: item.productId, quantity: item.quantity });
    }

    // 5 + 6. Create order
    const order = await Order.create({
      userId: req.user._id,
      customerDetails: { fullName, phone, address, city, state, pincode },
      items: orderItems,
      totalAmount,
      paymentMethod: 'COD',
      orderStatus: 'Pending',
    });

    // 8. Clear cart
    cart.items = [];
    cart.updatedAt = Date.now();
    await cart.save();

    res.status(201).json({ message: 'Order placed successfully', order });
  } catch (err) {
    for (const r of reserved) await Product.findByIdAndUpdate(r.productId, { $inc: { stock: r.quantity } }).catch(() => {});
    next(err);
  }
};

// GET /api/orders/my-orders
exports.getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) { next(err); }
};

// GET /api/orders  (admin)  ?status=&search=
exports.getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && STATUSES.includes(status)) filter.orderStatus = status;
    const orders = await Order.find(filter).populate('userId', 'name email phone').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) { next(err); }
};

// PUT /api/orders/:id/status  (admin)  body: { status }
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid order status' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.orderStatus === 'Cancelled') return res.status(400).json({ message: 'Cancelled orders cannot be changed' });
    if (order.orderStatus === 'Delivered') return res.status(400).json({ message: 'Delivered orders cannot be changed' });

    // If admin cancels, put the stock back
    if (status === 'Cancelled') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
      }
    }
    order.orderStatus = status;
    await order.save();
    res.json({ message: `Order marked as ${status}`, order });
  } catch (err) { next(err); }
};

// PUT /api/orders/:id/cancel  (customer can cancel own Pending order)
exports.cancelMyOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.orderStatus !== 'Pending')
      return res.status(400).json({ message: 'Only pending orders can be cancelled' });
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, { $inc: { stock: item.quantity } });
    }
    order.orderStatus = 'Cancelled';
    await order.save();
    res.json({ message: 'Order cancelled', order });
  } catch (err) { next(err); }
};
