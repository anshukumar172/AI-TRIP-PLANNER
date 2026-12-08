# AI-Powered Travel Itinerary Planner

Full-stack Travel Itinerary Planner built with **Angular**, **Node.js + Express**, **PostgreSQL**, and **Groq AI**.

## Architecture

- **Frontend (`frontend/`)**: Angular 19 (Standalone Components, Reactive Forms, Router, Route Guards, HTTP Interceptors, Bootstrap 5).
- **Backend (`backend/`)**: Node.js, Express.js, `pg` (PostgreSQL), JWT (`jsonwebtoken`), `bcrypt`, `express-validator`, `winston`, `groq-sdk`.
- **Database (`database/`)**: PostgreSQL relational schema (`schema.sql`, `seed.sql`) with 7 tables (`users`, `trips`, `destinations`, `itinerary_days`, `itinerary_activities`, `notes`, `chat_messages`).

## Setup Instructions

### 1. Database (PostgreSQL)
Create development and test databases, then run:
```sql
psql -U postgres -d ai_trip_planner -f database/schema.sql
psql -U postgres -d ai_trip_planner -f database/seed.sql
```

### 2. Backend
```bash
cd backend
cp ../.env.example .env
# Fill in DB_PASSWORD, JWT_SECRET, GROQ_API_KEY
npm install
npm run dev
```
Backend runs on `http://localhost:5000`.

### 3. Frontend
```bash
cd frontend
npm install
npm start
```
Frontend runs on `http://localhost:4200`.

## Running Tests

### Backend (Jest + Supertest)
```bash
cd backend
npm test
```

### Frontend (Jasmine + Karma)
```bash
cd frontend
npm test -- --watch=false --browsers=ChromeHeadless
```

## Key API Endpoints

- `POST /api/auth/register` & `POST /api/auth/login` & `GET /api/auth/profile`
- `GET/POST /api/trips`, `GET/PUT/DELETE /api/trips/:id`
- `POST /api/trips/manual` (Manual form -> Groq AI itinerary)
- `POST /api/trips/chat` (Conversational AI chatbot -> Groq AI)
- `POST /api/ai/generate-itinerary`
- `GET/POST /api/trips/:id/destinations`, `PUT/DELETE /api/destinations/:id`
- `GET/POST /api/trips/:id/itinerary`, `PUT/DELETE /api/itinerary/:id`
- `GET/POST /api/trips/:id/notes`, `PUT/DELETE /api/notes/:id`
- `GET/DELETE /api/chat/history/:conversationId`
