const Category = require('../models/Category');
const Product = require('../models/Product');

// Escape special characters so names like "C++" or "Boots (Men)" don't crash the RegExp
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/categories  (public) - includes how many products use each category
exports.getCategories = async (req, res, next) => {
  try {
    const cats = await Category.find().sort({ name: 1 }).lean();
    const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
    const map = {};
    counts.forEach((c) => { map[c._id] = c.count; });
    res.json(cats.map((c) => ({ ...c, productCount: map[c.name] || 0 })));
  } catch (err) { next(err); }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Category name is required' });
    const exists = await Category.findOne({ name: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') });
    if (exists) return res.status(400).json({ message: 'Category already exists' });
    const cat = await Category.create({ name: name.trim(), description });
    res.status(201).json(cat);
  } catch (err) { next(err); }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat) return res.status(404).json({ message: 'Category not found' });
    const oldName = cat.name;
    if (req.body.name !== undefined) {
      if (!req.body.name.trim()) return res.status(400).json({ message: 'Category name is required' });
      const dup = await Category.findOne({ name: new RegExp(`^${escapeRegex(req.body.name.trim())}$`, 'i'), _id: { $ne: cat._id } });
      if (dup) return res.status(400).json({ message: 'Another category already uses that name' });
      cat.name = req.body.name.trim();
    }
    if (req.body.description !== undefined) cat.description = req.body.description;
    await cat.save();
    if (oldName !== cat.name) await Product.updateMany({ category: oldName }, { category: cat.name });
    res.json(cat);
  } catch (err) { next(err); }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat) return res.status(404).json({ message: 'Category not found' });
    const used = await Product.countDocuments({ category: cat.name });
    if (used > 0)
      return res.status(400).json({ message: `Cannot delete: ${used} product(s) are using this category` });
    await cat.deleteOne();
    res.json({ message: 'Category deleted' });
  } catch (err) { next(err); }
};
