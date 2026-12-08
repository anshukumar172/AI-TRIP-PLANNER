const logger = require('../config/logger');

const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  logger.error('Request error', {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message: err.message,
  });

  if (err.code === '23505') {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }
  if (err.code === '23503') {
    return res.status(400).json({ error: 'Referenced resource does not exist.' });
  }
  if (err.code === 'ECONNREFUSED' || err.code === '28P01') {
    return res.status(503).json({ error: 'Database service is currently unavailable.' });
  }

  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal server error. Please try again later.' : err.message,
  });
};

module.exports = { errorHandler };
