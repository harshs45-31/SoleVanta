const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

// GET /api/admin/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const [totalCustomers, totalProducts, totalOrders, pendingOrders, deliveredOrders, revenueAgg, recentOrders, lowStock] =
      await Promise.all([
        User.countDocuments({ role: 'customer' }),
        Product.countDocuments(),
        Order.countDocuments(),
        Order.countDocuments({ orderStatus: 'Pending' }),
        Order.countDocuments({ orderStatus: 'Delivered' }),
        // Revenue = all orders except cancelled ones
        Order.aggregate([
          { $match: { orderStatus: { $ne: 'Cancelled' } } },
          { $group: { _id: null, total: { $sum: '$totalAmount' } } },
        ]),
        Order.find().sort({ createdAt: -1 }).limit(5).populate('userId', 'name'),
        Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(5).select('name stock'),
      ]);

    res.json({
      totalCustomers, totalProducts, totalOrders, pendingOrders, deliveredOrders,
      totalRevenue: revenueAgg[0] ? revenueAgg[0].total : 0,
      recentOrders, lowStock,
    });
  } catch (err) { next(err); }
};
