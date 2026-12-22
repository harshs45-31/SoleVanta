const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const Category = require('../models/Category');

const parseSizes = (s) => {
  if (Array.isArray(s)) return s.map(Number).filter((n) => !isNaN(n));
  if (typeof s === 'string' && s.trim()) return s.split(',').map((x) => Number(x.trim())).filter((n) => !isNaN(n) && n > 0);
  return [];
};

const removeLocalImage = (imgPath) => {
  if (imgPath && imgPath.startsWith('/uploads/')) {
    const file = path.join(__dirname, '..', imgPath);
    fs.unlink(file, () => {});
  }
};

// GET /api/products?search=&category=&sort=&featured=&limit=
exports.getProducts = async (req, res, next) => {
  try {
    const { search, category, sort, featured, limit } = req.query;
    const filter = {};
    if (search) filter.name = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (category && category !== 'All') filter.category = category;
    if (featured === 'true') filter.isFeatured = true;

    let sortBy = { createdAt: -1 };
    if (sort === 'price_asc') sortBy = { price: 1 };
    if (sort === 'price_desc') sortBy = { price: -1 };

    let q = Product.find(filter).sort(sortBy);
    if (Number(limit) > 0) q = q.limit(Math.min(Number(limit), 100));
    const products = await q;
    res.json(products);
  } catch (err) { next(err); }
};

// GET /api/products/:id
exports.getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) { next(err); }
};

const validateProductBody = async (body) => {
  const { name, category, price, stock } = body;
  if (!name || !category || price === undefined || price === '' || stock === undefined || stock === '')
    return 'Name, category, price and stock are required';
  if (isNaN(Number(price)) || Number(price) < 0) return 'Price must be a positive number';
  if (isNaN(Number(stock)) || Number(stock) < 0) return 'Stock must be zero or more';
  const cat = await Category.findOne({ name: category });
  if (!cat) return 'Selected category does not exist. Create it in Manage Categories first.';
  return null;
};

// POST /api/products (admin) - multipart/form-data with optional "image" file
exports.createProduct = async (req, res, next) => {
  try {
    const error = await validateProductBody(req.body);
    if (error) { if (req.file) removeLocalImage(`/uploads/${req.file.filename}`); return res.status(400).json({ message: error }); }
    const { name, description, category, price, stock, isFeatured } = req.body;
    const product = await Product.create({
      name, description, category,
      price: Number(price), stock: Number(stock),
      sizes: parseSizes(req.body.sizes),
      isFeatured: isFeatured === 'true' || isFeatured === true,
      image: req.file ? `/uploads/${req.file.filename}` : '',
    });
    res.status(201).json(product);
  } catch (err) { next(err); }
};

// PUT /api/products/:id (admin)
exports.updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const merged = { ...product.toObject(), ...req.body };
    const error = await validateProductBody(merged);
    if (error) { if (req.file) removeLocalImage(`/uploads/${req.file.filename}`); return res.status(400).json({ message: error }); }

    const { name, description, category, price, stock, isFeatured } = req.body;
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (category !== undefined) product.category = category;
    if (price !== undefined) product.price = Number(price);
    if (stock !== undefined) product.stock = Number(stock);
    if (req.body.sizes !== undefined) product.sizes = parseSizes(req.body.sizes);
    if (isFeatured !== undefined) product.isFeatured = isFeatured === 'true' || isFeatured === true;
    if (req.file) { removeLocalImage(product.image); product.image = `/uploads/${req.file.filename}`; }

    await product.save();
    res.json(product);
  } catch (err) { next(err); }
};

// DELETE /api/products/:id (admin)
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    removeLocalImage(product.image);
    await product.deleteOne();
    res.json({ message: 'Product deleted' });
  } catch (err) { next(err); }
};
