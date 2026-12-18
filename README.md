# Venuora Live — Concert Seat Booking System

A full-stack, high-concurrency concert and stadium seat booking platform featuring a **React 19 + Vite + HTML5 Canvas** interactive arena seat map and a **Node.js + Express + MongoDB Replica Set + Socket.IO** transactional backend.

> Looking for detailed backend API specifications? See [`backend/README.md`](./backend/README.md).

---

## Key Features

### Frontend (`frontend/`)
- **60fps Canvas Arena Seat Map (`CanvasSeatMap`)**: Renders concentric curved stadium tiers supporting **50,000+ seats** with an `O(1)` spatial hash grid for instant hover, pan, zoom, and click hit-testing.
- **Real-Time Seat Updates**: Subscribes to Socket.IO room updates (`event:<eventId>`) to reflect live holds, expirations, and sold seats across clients.
- **Booking & Checkout Flow**: 5-minute hold countdown timer, max 6 seats per booking, idempotent checkout with simulated payment methods, digital ticket passes, and printable tickets.
- **Client-Side Demo Mode Fallback**: Configurable via `VITE_FORCE_DEMO_MODE` (or automatic fallback when the backend is unreachable) with an in-memory mock adapter.
- **Admin Console**: Dashboard for live event capacity & sales statistics, event creation, seat section generation, and booking management.
- **Dark / Light Theme**: Persistent theme switching with Tailwind CSS v4.

### Backend (`backend/`)
- **ACID Transactional Seat Holds & Checkout**: Multi-document MongoDB Replica Set transactions (`snapshot` read concern, `majority` write concern) with conditional atomic `Seat.updateMany` and `WriteConflict` retries (`409 SEATS_UNAVAILABLE` on contention).
- **Idempotency & Payment Failure Policy**: Unique compound index on `(userId, idempotencyKey)` prevents duplicate charges; simulated payment declines (`402 PAYMENT_DECLINED`) preserve the active hold until expiration so users can retry.
- **Automatic Hold Expiration**: Background worker (`holdExpirationWorker`) and read-time normalization release expired holds (`status === "HELD"` and `holdExpiresAt <= now`) back to `AVAILABLE`.
- **Scale & Overload Protection**: In-memory event metadata caching, chunked `bulkWrite` seat generation, optional edge waiting room admission tokens (`X-Queue-Token`), request shedding (`503 SERVER_OVERLOADED`), `helmet`, strict Zod `.strict()` validation, and per-route `express-rate-limit`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, React Router 7, TanStack Query, Tailwind CSS v4, Axios, Socket.IO Client, Lucide Icons, Sonner |
| **Backend** | Node.js (>= 20, ESM), Express 4, Mongoose 8, MongoDB (Replica Set), Socket.IO 4, Zod, bcrypt, JSON Web Tokens |
| **Testing** | Vitest, Supertest, `mongodb-memory-server` (`MongoMemoryReplSet`) |

---

## Repository Structure

```text
consert-booking-app/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment & MongoDB connection config
│   │   ├── controllers/     # Auth, Events, Bookings, Admin controllers
│   │   ├── middleware/      # Auth, Zod validation, rate limiting, overload, waiting room
│   │   ├── models/          # Mongoose schemas (User, Event, Seat, Booking)
│   │   ├── repositories/    # Data access layer
│   │   ├── routes/          # REST API routes (/api/health, /auth, /events, /bookings, /admin)
│   │   ├── services/        # Business logic, concurrency/transactions, payment simulation
│   │   ├── sockets/         # Socket.IO room & broadcast handlers
│   │   ├── utils/           # API envelopes, logger, seat generator
│   │   ├── validators/      # Zod request/query/param schemas
│   │   └── workers/         # Hold expiration worker & 50k-seat DB seeder
│   ├── tests/               # Integration, concurrency, expiration, admin & socket tests
│   ├── .env.example
│   ├── package.json
│   └── README.md            # Detailed backend & API reference
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client, API modules, demo data & mock adapter
│   │   ├── components/      # Canvas seat map, arena overview, layout, ticket pass, UI primitives
│   │   ├── context/         # AuthContext, BookingContext, ThemeContext
│   │   ├── hooks/           # useCountdown, useSeatSocket
│   │   ├── pages/           # Public, protected booking, and admin pages
│   │   ├── routes/          # ProtectedRoute & AdminRoute guards
│   │   └── utils/           # Constants, formatters, ticket printer
│   ├── .env.example
│   ├── index.html
│   └── package.json
└── README.md
```

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20.0.0`
- **MongoDB Replica Set** (MongoDB Atlas cluster or local `mongod --replSet rs0`), required for MongoDB multi-document ACID transactions (`session.startTransaction()`).

### 1. Start the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your `MONGODB_URI` (replica set URI) and `JWT_SECRET` (at least 16 characters), then seed the database (creates demo users and a 50,000-seat event):

```bash
npm run seed
npm run dev
```

The API server runs by default on `http://localhost:5000` (health check: `GET /api/health`).

### 2. Start the Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The Vite dev server runs by default on `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env.example`)
- `PORT` — API server port (default `5000`)
- `CORS_ORIGIN` — Allowed frontend origin(s), comma-separated (default `http://localhost:5173`)
- `MONGODB_URI` — MongoDB Replica Set connection string
- `JWT_SECRET` / `JWT_EXPIRES_IN` — JWT signing secret and expiry (default `7d`)
- `HOLD_DURATION_SECONDS` — Seat hold TTL in seconds (default `300`)
- `MAX_SEATS_PER_BOOKING` — Maximum seats per hold/booking (default `6`)
- `WAITING_ROOM_ENABLED` / `WAITING_ROOM_SECRET` — Optional HMAC queue admission gate

### Frontend (`frontend/.env.example`)
- `VITE_API_URL` — Backend REST base URL (default `http://localhost:5000`)
- `VITE_SOCKET_URL` — Socket.IO server URL (default `http://localhost:5000`)
- `VITE_FORCE_DEMO_MODE` — Set `"true"` to run purely with the client-side mock adapter (default `"false"`)

---

## Demo Accounts

### Backend Seeded Accounts (`npm run seed` in `backend/`)
- **Admin:** `admin@concertapp.local` / `AdminPass123!`
- **Fan:** `fan@concertapp.local` / `UserPass123!`

### Frontend Demo Mode Accounts (when demo mode is active)
- **Admin:** `admin@venuora.demo` / `demo1234`
- **Fan:** `fan@venuora.demo` / `demo1234`

---

## Running Tests

Backend integration, concurrency, expiration, admin, and Socket.IO tests run against an in-memory MongoDB Replica Set (`mongodb-memory-server`):

```bash
cd backend
npm test
```

Build and preview the frontend production bundle:

```bash
cd frontend
npm run build
npm run preview
```
