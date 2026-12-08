-- Seed data for development/testing (optional)
-- Passwords should be hashed with bcrypt in production.
-- Example user: demo@travelplanner.com / Demo@1234
INSERT INTO users (full_name, email, phone, password_hash)
VALUES (
    'Demo Traveller',
    'demo@travelplanner.com',
    '+919876543210',
    '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW'
)
ON CONFLICT (email) DO NOTHING;
