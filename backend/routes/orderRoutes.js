const router = require('express').Router();
const c = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/auth');

router.post('/', protect, c.placeOrder);
router.get('/my-orders', protect, c.getMyOrders);
router.put('/:id/cancel', protect, c.cancelMyOrder);
router.get('/', protect, adminOnly, c.getAllOrders);
router.put('/:id/status', protect, adminOnly, c.updateOrderStatus);

module.exports = router;
