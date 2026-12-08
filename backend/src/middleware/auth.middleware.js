const jwt = require('jsonwebtoken');
const logger = require('../config/logger');
const userRepo = require('../repositories/user.repository');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Access denied. No authentication token provided.' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';
    const decoded = jwt.verify(token, secret);

    // Verify live account status & role in DB when available
    if (process.env.NODE_ENV !== 'test') {
      const dbUser = await userRepo.findById(decoded.id);
      if (!dbUser || dbUser.status !== 'ACTIVE') {
        return res.status(401).json({ error: 'Account is inactive or no longer exists.' });
      }
      req.user = { id: dbUser.id, email: dbUser.email, role: dbUser.role };
    } else {
      req.user = { id: decoded.id, email: decoded.email, role: decoded.role || 'USER' };
    }
    next();
  } catch (err) {
    logger.warn('JWT verification failed', { reason: err.name });
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'ADMIN') {
    logger.warn('Unauthorized admin access attempt', { userId: req.user.id, role: req.user.role });
    return res.status(403).json({ error: 'Forbidden. Administrator privileges required.' });
  }
  next();
};

module.exports = { authenticateToken, requireAdmin };
