-- Manual Single-Admin Creation Script for MySQL Workbench
-- Password (plaintext for login only): Admin@12345
-- Stored using BCrypt (cost 10)
USE ai_trip_planner;

INSERT INTO users (full_name, email, phone, password_hash, role, status)
SELECT
    'System Admin',
    'admin@tripplanner.com',
    '+910000000000',
    '$2b$10$OOB1dBLsebX2JmNSqgNP2uJzgwu62Mhcii6r9PHkJzPwGZi1ToNpW',
    'ADMIN',
    'ACTIVE'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE role = 'ADMIN'
)
AND NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'admin@tripplanner.com'
);

SELECT id, full_name, email, role, status, created_at
FROM users
WHERE role = 'ADMIN';
