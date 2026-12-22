const User = require('../models/User');
const Order = require('../models/Order');

// GET /api/users?search=   (admin) - customers with order counts
exports.getUsers = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { role: 'customer' };
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    const counts = await Order.aggregate([{ $group: { _id: '$userId', count: { $sum: 1 } } }]);
    const map = {};
    counts.forEach((c) => { map[c._id.toString()] = c.count; });
    res.json(users.map((u) => ({ ...u, totalOrders: map[u._id.toString()] || 0 })));
  } catch (err) { next(err); }
};

// GET /api/users/:id   (admin) - one customer + order history
exports.getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user) return res.status(404).json({ message: 'Customer not found' });
    const orders = await Order.find({ userId: user._id }).sort({ createdAt: -1 });
    res.json({ ...user, totalOrders: orders.length, orders });
  } catch (err) { next(err); }
};
