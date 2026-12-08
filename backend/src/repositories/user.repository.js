const db = require('../config/db');

const findByEmail = async (email) => {
  const result = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  return result.rows[0] || null;
};

const findById = async (id) => {
  const result = await db.query(
    'SELECT id, full_name, email, phone, role, status, last_login, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );
  return result.rows[0] || null;
};

const createUser = async ({ full_name, email, phone, password_hash }) => {
  const res = await db.query(
    "INSERT INTO users (full_name, email, phone, password_hash, role, status) VALUES (?, ?, ?, ?, 'USER', 'ACTIVE')",
    [full_name, email, phone, password_hash]
  );
  if (res.rows && res.rows[0]) return res.rows[0];
  return findById(res.insertId);
};

const updateLastLogin = async (id) => {
  await db.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [id]);
};

module.exports = { findByEmail, findById, createUser, updateLastLogin };
