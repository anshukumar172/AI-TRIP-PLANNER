const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userRepo = require('../repositories/user.repository');
const db = require('../config/db');
const logger = require('../config/logger');

const register = async (req, res, next) => {
  try {
    if (req.body.role && String(req.body.role).toUpperCase() === 'ADMIN') {
      return res.status(403).json({ error: 'Public registration as ADMIN is forbidden.' });
    }

    const { full_name, email, phone, password } = req.body;
    const existing = await userRepo.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await userRepo.createUser({ full_name, email, phone, password_hash });

    logger.info('User registered', { userId: user.id });

    const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';
    const token = jwt.sign({ id: user.id, email: user.email, role: 'USER' }, secret, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    res.status(201).json({ user: { ...user, role: user.role || 'USER' }, token });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await userRepo.findByEmail(email);
    if (!user) {
      logger.warn('Failed login attempt - user not found');
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      logger.warn('Failed login attempt - invalid password', { userId: user.id });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.status && user.status !== 'ACTIVE') {
      logger.warn('Blocked login for non-active user', { userId: user.id, status: user.status });
      return res.status(403).json({
        error: `Your account is ${user.status.toLowerCase()}. Please contact the administrator.`,
      });
    }

    await userRepo.updateLastLogin(user.id);
    const role = user.role || 'USER';

    if (role === 'ADMIN') {
      await db.query(
        "INSERT INTO admin_activity_logs (admin_id, action, entity_type, entity_id, details) VALUES (?, 'ADMIN_LOGIN', 'USER', ?, 'Admin logged in')",
        [user.id, user.id]
      ).catch(() => {});
    }

    logger.info('User logged in', { userId: user.id, role });

    const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_me';
    const token = jwt.sign({ id: user.id, email: user.email, role }, secret, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    const { password_hash: _, single_admin_guard: __, ...safeUser } = user;
    res.json({ user: { ...safeUser, role }, token });
  } catch (err) {
    next(err);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await userRepo.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getProfile };
