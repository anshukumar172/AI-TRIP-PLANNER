const mysql = require('mysql2/promise');
require('dotenv').config();

const isTest = process.env.NODE_ENV === 'test';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  database: isTest
    ? process.env.TEST_DB_NAME || 'ai_trip_planner_test'
    : process.env.DB_NAME || 'ai_trip_planner',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
});

const convertPlaceholders = (sql) => sql.replace(/\$\d+/g, '?');

const query = async (text, params = []) => {
  const [rows] = await pool.execute(convertPlaceholders(text), params);
  return { rows: Array.isArray(rows) ? rows : [], insertId: rows.insertId, affectedRows: rows.affectedRows };
};

const getClient = async () => {
  const conn = await pool.getConnection();
  return {
    query: async (text, params = []) => {
      if (text === 'BEGIN') return conn.beginTransaction();
      if (text === 'COMMIT') return conn.commit();
      if (text === 'ROLLBACK') return conn.rollback();
      const [rows] = await conn.execute(convertPlaceholders(text), params);
      return { rows: Array.isArray(rows) ? rows : [], insertId: rows.insertId, affectedRows: rows.affectedRows };
    },
    release: () => conn.release(),
  };
};

module.exports = { query, getClient, pool };
