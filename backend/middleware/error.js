exports.notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  console.error(`[${req.method} ${req.originalUrl}]`, err.stack || err.message);

  // Use the status the error carries (e.g. 400 for bad JSON), else whatever was set, else 500
  let status = err.status || err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Server error';

  if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid JSON in request body'; }
  if (err.name === 'CastError') { status = 400; message = 'Invalid ID format'; }
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  if (err.code === 11000) { status = 400; message = 'Duplicate value: that record already exists'; }
  if (err.name === 'MulterError') { status = 400; }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') { status = 401; message = 'Invalid or expired token. Please login again.'; }

  // Don't leak internal details to clients in production
  if (status === 500 && process.env.NODE_ENV === 'production') message = 'Server error';
  res.status(status).json({ message });
};
