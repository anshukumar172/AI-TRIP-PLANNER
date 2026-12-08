process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

jest.mock('../config/db', () => ({
  query: jest.fn(),
  getClient: jest.fn(),
  pool: { on: jest.fn() },
}));

jest.mock('../services/groq.service', () => ({
  generateItinerary: jest.fn(),
  processChatMessage: jest.fn(),
}));

const db = require('../config/db');
const groqService = require('../services/groq.service');
const app = require('../app');

const makeToken = (id = 1, email = 'user@test.com', role = 'USER') =>
  jwt.sign({ id, email, role }, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('AI Trip Planner Backend API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/health', () => {
    it('returns 200 ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  describe('Auth API', () => {
    it('registers a new user', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [] }) // findByEmail
        .mockResolvedValueOnce({
          rows: [{ id: 1, full_name: 'Test User', email: 'user@test.com', phone: '9876543210' }],
        });

      const res = await request(app).post('/api/auth/register').send({
        full_name: 'Test User',
        email: 'user@test.com',
        phone: '9876543210',
        password: 'Password1',
        confirm_password: 'Password1',
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.email).toBe('user@test.com');
    });

    it('rejects duplicate email registration', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 1, email: 'user@test.com' }] });

      const res = await request(app).post('/api/auth/register').send({
        full_name: 'Test User',
        email: 'user@test.com',
        phone: '9876543210',
        password: 'Password1',
        confirm_password: 'Password1',
      });

      expect(res.statusCode).toBe(409);
    });

    it('rejects invalid registration input', async () => {
      const res = await request(app).post('/api/auth/register').send({
        full_name: '',
        email: 'bad-email',
        phone: '123',
        password: 'weak',
        confirm_password: 'diff',
      });
      expect(res.statusCode).toBe(400);
    });

    it('logs in a valid user', async () => {
      const hash = await bcrypt.hash('Password1', 10);
      db.query.mockResolvedValueOnce({
        rows: [{ id: 1, full_name: 'Test User', email: 'user@test.com', password_hash: hash }],
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'user@test.com',
        password: 'Password1',
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.token).toBeDefined();
    });

    it('rejects invalid login credentials', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });
      const res = await request(app).post('/api/auth/login').send({
        email: 'missing@test.com',
        password: 'Password1',
      });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('JWT Middleware', () => {
    it('blocks requests without token', async () => {
      const res = await request(app).get('/api/trips');
      expect(res.statusCode).toBe(401);
    });

    it('blocks requests with invalid token', async () => {
      const res = await request(app).get('/api/trips').set('Authorization', 'Bearer invalid.token.here');
      expect(res.statusCode).toBe(401);
    });
  });

  describe('Trips CRUD & Ownership', () => {
    const token = makeToken(1, 'user@test.com');

    it('gets trips for authenticated user', async () => {
      db.query.mockResolvedValueOnce({
        rows: [{ id: 10, user_id: 1, title: 'Goa Trip', destination: 'Goa', planning_method: 'MANUAL' }],
      });
      const res = await request(app).get('/api/trips').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.trips).toHaveLength(1);
    });

    it('creates a trip with itinerary', async () => {
      const mockClient = {
        query: jest
          .fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [{ id: 10, title: 'Goa Trip' }] }) // INSERT trip
          .mockResolvedValueOnce({ rows: [{ id: 100 }] }) // INSERT day
          .mockResolvedValueOnce({}) // INSERT activity
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn(),
      };
      db.getClient.mockResolvedValueOnce(mockClient);

      const res = await request(app)
        .post('/api/trips')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Goa Trip',
          destination: 'Goa',
          start_date: '2026-12-15',
          end_date: '2026-12-18',
          duration: 3,
          travellers: 2,
          budget: 10000,
          planning_method: 'MANUAL',
          days: [
            {
              day_number: 1,
              activities: [{ activity_time: 'Morning', activity_name: 'Beach Walk', estimated_cost: 0 }],
            },
          ],
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.trip.id).toBe(10);
    });

    it('updates a trip', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 10, title: 'Updated Goa' }] });
      const res = await request(app)
        .put('/api/trips/10')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated Goa' });
      expect(res.statusCode).toBe(200);
      expect(res.body.trip.title).toBe('Updated Goa');
    });

    it('prevents accessing/deleting another user trip (returns 404)', async () => {
      db.query.mockResolvedValueOnce({ rows: [] });
      const res = await request(app).delete('/api/trips/999').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(404);
    });

    it('deletes own trip', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 10 }] });
      const res = await request(app).delete('/api/trips/10').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
    });
  });

  describe('Manual & Chatbot AI Planning', () => {
    const token = makeToken(1, 'user@test.com');

    it('generates manual trip itinerary', async () => {
      groqService.generateItinerary.mockResolvedValueOnce({
        title: '3-Day Goa Trip',
        days: [{ day_number: 1, activities: [] }],
      });

      const res = await request(app)
        .post('/api/trips/manual')
        .set('Authorization', `Bearer ${token}`)
        .send({
          destination: 'Goa',
          start_date: '2026-12-15',
          end_date: '2026-12-17',
          travellers: 2,
          budget: 10000,
          preferences: ['Beaches'],
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.planning_method).toBe('MANUAL');
      expect(res.body.itinerary.title).toBe('3-Day Goa Trip');
    });

    it('handles chatbot follow-up and itinerary generation', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [] }) // getHistory
        .mockResolvedValueOnce({ rows: [{}] }) // save user msg
        .mockResolvedValueOnce({ rows: [] }) // logAiUsage
        .mockResolvedValueOnce({ rows: [{}] }); // save assistant msg

      groqService.processChatMessage.mockResolvedValueOnce({
        status: 'needs_info',
        reply: 'How many people are travelling?',
        extracted: { destination: 'Goa', duration: 3 },
        itinerary: null,
      });

      const res = await request(app)
        .post('/api/trips/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ message: 'Plan a trip to Goa for 3 days.', conversation_id: 'conv-1' });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('needs_info');
      expect(res.body.planning_method).toBe('CHATBOT');
    });

    it('handles AI service failure gracefully', async () => {
      const err = new Error('AI service is temporarily unavailable.');
      err.statusCode = 502;
      groqService.generateItinerary.mockRejectedValueOnce(err);

      const res = await request(app)
        .post('/api/ai/generate-itinerary')
        .set('Authorization', `Bearer ${token}`)
        .send({ destination: 'Goa', duration: 3 });

      expect(res.statusCode).toBe(502);
      expect(res.body.error).toContain('unavailable');
    });

    it('handles database connection error gracefully', async () => {
      const dbErr = new Error('connect ECONNREFUSED');
      dbErr.code = 'ECONNREFUSED';
      db.query.mockRejectedValueOnce(dbErr);

      const res = await request(app).get('/api/trips').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(503);
    });
  });

  describe('Admin RBAC & Security Controls', () => {
    const userToken = makeToken(1, 'user@test.com', 'USER');
    const adminToken = makeToken(2, 'admin@tripplanner.com', 'ADMIN');

    it('rejects public registration with role ADMIN (HTTP 403)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        full_name: 'Fake Admin',
        email: 'fake@test.com',
        phone: '9876543210',
        password: 'Password1',
        confirm_password: 'Password1',
        role: 'ADMIN',
      });
      expect(res.statusCode).toBe(403);
    });

    it('blocks unauthenticated access to Admin APIs (HTTP 401)', async () => {
      const res = await request(app).get('/api/admin/users');
      expect(res.statusCode).toBe(401);
    });

    it('blocks normal USER from Admin APIs (HTTP 403)', async () => {
      const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${userToken}`);
      expect(res.statusCode).toBe(403);
    });

    it('allows ADMIN to fetch users list (HTTP 200)', async () => {
      db.query
        .mockResolvedValueOnce({ rows: [{ id: 1, full_name: 'User One', email: 'u1@test.com', role: 'USER', status: 'ACTIVE', trip_count: 2 }] })
        .mockResolvedValueOnce({ rows: [{ total: 1 }] });

      const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.users).toHaveLength(1);
    });

    it('prevents deleting the Admin account (HTTP 403)', async () => {
      db.query.mockResolvedValueOnce({ rows: [{ id: 2, role: 'ADMIN', email: 'admin@tripplanner.com' }] });

      const res = await request(app).delete('/api/admin/users/2').set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(403);
    });

    it('prevents modifying Admin role via profile update (HTTP 403)', async () => {
      const res = await request(app)
        .put('/api/admin/profile')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ full_name: 'Admin', role: 'USER' });
      expect(res.statusCode).toBe(403);
    });

    it('allows ADMIN to view any user trip and delete it with audit log', async () => {
      db.query
        .mockResolvedValueOnce({ affectedRows: 1, rows: [] }) // DELETE trip
        .mockResolvedValueOnce({ rows: [] }); // audit log

      const res = await request(app).delete('/api/admin/trips/10').set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
    });
  });
});
