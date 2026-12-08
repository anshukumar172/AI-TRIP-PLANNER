require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ai_trip_planner',
    allowPublicKeyRetrieval: true,
    multipleStatements: true,
  });

  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
    [process.env.DB_NAME || 'ai_trip_planner']
  );
  const names = cols.map((c) => c.COLUMN_NAME);

  if (!names.includes('role')) {
    await conn.query(`
      ALTER TABLE users
        ADD COLUMN role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
        ADD COLUMN status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED', 'DELETED') NOT NULL DEFAULT 'ACTIVE',
        ADD COLUMN last_login TIMESTAMP NULL DEFAULT NULL,
        ADD COLUMN single_admin_guard TINYINT
          GENERATED ALWAYS AS (CASE WHEN role = 'ADMIN' THEN 1 ELSE NULL END) STORED UNIQUE
    `);
    await conn.query('CREATE INDEX idx_users_role ON users(role)');
    await conn.query('CREATE INDEX idx_users_status ON users(status)');
    await conn.query('CREATE INDEX idx_users_created_at ON users(created_at)');
    await conn.query('CREATE INDEX idx_trips_created_at ON trips(created_at)');
  }

  const migrationSql = fs.readFileSync(
    path.join(__dirname, '../../../database/migration_admin_mysql.sql'),
    'utf8'
  );
  const part2 = migrationSql.split('-- 2. Admin Activity Logs')[1];
  await conn.query('-- 2. Admin Activity Logs' + part2);

  const seedSql = fs.readFileSync(
    path.join(__dirname, '../../../database/seed_admin_mysql.sql'),
    'utf8'
  );
  await conn.query(seedSql);

  const [admins] = await conn.query(
    "SELECT id, full_name, email, role, status FROM users WHERE role = 'ADMIN'"
  );
  console.log('MIGRATION_AND_SEED_OK', JSON.stringify(admins));
  await conn.end();
})().catch((err) => {
  console.error('MIGRATION_ERROR:', err.message);
  process.exit(1);
});
