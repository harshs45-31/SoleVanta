const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Builds the cart response with LIVE product data from MongoDB (never trusts the frontend)
const buildCartResponse = async (userId) => {
  const cart = await Cart.findOne({ userId }).populate('items.productId');
  if (!cart) return { items: [], totalAmount: 0, totalItems: 0 };

  // Drop items whose product has been deleted by admin
  const validItems = cart.items.filter((i) => i.productId);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    cart.updatedAt = Date.now();
    await cart.save();
  }

  const items = validItems.map((i) => ({
    _id: i._id,
    productId: i.productId._id,
    name: i.productId.name,
    image: i.productId.image,
    category: i.productId.category,
    price: i.productId.price,
    stock: i.productId.stock,
    quantity: i.quantity,
    selectedSize: i.selectedSize,
    subtotal: i.productId.price * i.quantity,
  }));
  const totalAmount = items.reduce((s, i) => s + i.subtotal, 0);
  const totalItems = items.reduce((s, i) => s + i.quantity, 0);
  return { items, totalAmount, totalItems };
};

// GET /api/cart
exports.getCart = async (req, res, next) => {
  try { res.json(await buildCartResponse(req.user._id)); } catch (err) { next(err); }
};

// POST /api/cart   body: { productId, quantity, selectedSize }
exports.addToCart = async (req, res, next) => {
  try {
    const { productId, selectedSize } = req.body;
    const quantity = Number(req.body.quantity) || 1;
    if (!productId || !selectedSize) return res.status(400).json({ message: 'Product and size are required' });
    if (quantity < 1) return res.status(400).json({ message: 'Quantity must be at least 1' });

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (!product.sizes.includes(Number(selectedSize)))
      return res.status(400).json({ message: 'Selected size is not available' });
    if (product.stock < 1) return res.status(400).json({ message: 'Product is out of stock' });

    let cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) cart = new Cart({ userId: req.user._id, items: [] });

    const existing = cart.items.find(
      (i) => i.productId.toString() === productId && i.selectedSize === Number(selectedSize)
    );
    const newQty = (existing ? existing.quantity : 0) + quantity;
    if (newQty > product.stock)
      return res.status(400).json({ message: `Only ${product.stock} pair(s) available in stock` });

    if (existing) existing.quantity = newQty;
    else cart.items.push({ productId, quantity, selectedSize: Number(selectedSize) });

    cart.updatedAt = Date.now();
    await cart.save();
    res.status(201).json(await buildCartResponse(req.user._id));
  } catch (err) { next(err); }
};

// PUT /api/cart/:itemId   body: { quantity }
exports.updateCartItem = async (req, res, next) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!quantity || quantity < 1) return res.status(400).json({ message: 'Quantity must be at least 1' });

    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ message: 'Cart item not found' });

    const product = await Product.findById(item.productId);
    if (!product) return res.status(404).json({ message: 'Product no longer available' });
    if (quantity > product.stock)
      return res.status(400).json({ message: `Only ${product.stock} pair(s) available in stock` });

    item.quantity = quantity;
    cart.updatedAt = Date.now();
    await cart.save();
    res.json(await buildCartResponse(req.user._id));
  } catch (err) { next(err); }
};

// DELETE /api/cart/:itemId
exports.removeCartItem = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    const item = cart.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ message: 'Cart item not found' });
    item.deleteOne();
    cart.updatedAt = Date.now();
    await cart.save();
    res.json(await buildCartResponse(req.user._id));
  } catch (err) { next(err); }
};
