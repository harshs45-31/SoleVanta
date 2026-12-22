const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const userPayload = (u) => ({
  _id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, createdAt: u.createdAt,
});

// POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;
    if (!name || !email || !phone || !password || !confirmPassword)
      return res.status(400).json({ message: 'All fields are required' });
    if (name.trim().length < 2)
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    if (!/^\S+@\S+\.\S+$/.test(email))
      return res.status(400).json({ message: 'Enter a valid email address' });
    if (!/^[6-9]\d{9}$/.test(phone))
      return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (password !== confirmPassword)
      return res.status(400).json({ message: 'Passwords do not match' });

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'This email is already registered' });

    const hashed = await bcrypt.hash(password, 10);
    // role is ALWAYS customer here - nobody can register as admin from the website
    const user = await User.create({ name, email, phone, password: hashed, role: 'customer' });

    res.status(201).json({
      message: 'Registration successful',
      token: generateToken(user._id, user.role),
      user: userPayload(user),
    });
  } catch (err) { next(err); }
};

const doLogin = (requiredRole) => async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Invalid email or password' });

    if (requiredRole === 'admin' && user.role !== 'admin')
      return res.status(403).json({ message: 'This account is not an admin account' });
    if (requiredRole === 'customer' && user.role !== 'customer')
      return res.status(403).json({ message: 'Admins must use the Admin Login page' });

    res.json({
      message: 'Login successful',
      token: generateToken(user._id, user.role),
      user: userPayload(user),
    });
  } catch (err) { next(err); }
};

// POST /api/auth/login  (customers)
exports.login = doLogin('customer');
// POST /api/auth/admin-login  (admins)
exports.adminLogin = doLogin('admin');

// GET /api/auth/me
exports.me = async (req, res) => res.json({ user: userPayload(req.user) });
