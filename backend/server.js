const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

dotenv.config();
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/error');

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET in backend/.env - please fill the .env file.');
  process.exit(1);
}

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // allow images to load in React
// CLIENT_URL can hold several origins separated by commas. localhost and 127.0.0.1 are both allowed in dev.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true); // Postman, curl, same-origin proxy
    const devOk = process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
    return allowedOrigins.includes(origin) || devOk ? cb(null, true) : cb(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json());

// General limit + stricter limit on login/register (stops password guessing)
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 1000, standardHeaders: true, legacyHeaders: false }));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50, message: { message: 'Too many attempts. Try again after 15 minutes.' } });
app.use(['/api/auth/login', '/api/auth/register', '/api/auth/admin-login'], authLimiter);

// Uploaded product images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/', (req, res) => res.json({ message: 'SOLEVANTA API is running' }));
// Quick check: open http://localhost:5000/api/health in the browser
app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));

// If MongoDB drops, answer immediately with 503 instead of hanging 10s and then returning a 500
app.use('/api', (req, res, next) =>
  mongoose.connection.readyState === 1
    ? next()
    : res.status(503).json({ message: 'Database is not connected. Please try again in a moment.' }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));

connectDB().then(() => {
  const server = app.listen(PORT, () => console.log(`SOLEVANTA API running on http://localhost:${PORT}`));
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') console.error(`Port ${PORT} is already in use. Close the other backend terminal or change PORT in .env (and the Vite proxy target).`);
    else console.error('Server error:', err.message);
    process.exit(1);
  });
});
