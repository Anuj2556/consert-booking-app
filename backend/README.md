# Concert Seat Booking System — Backend API

Node.js / Express.js / Mongoose backend for high-concurrency concert seat holds, transactional checkout, and real-time Socket.IO seat maps.

---

## 1. Installation & Environment Setup

### Prerequisites
- **Node.js** `>= 20.0.0` (ES Modules)
- **MongoDB Replica Set** (MongoDB Atlas or self-hosted replica set—required for multi-document ACID transactions)

### Install Dependencies
```bash
cd backend
npm install
```

### Environment Variables
Copy `.env.example` to `.env` and configure your values:
```bash
cp .env.example .env
```

Key variables:
- `PORT` (default `5000`)
- `CORS_ORIGIN` (comma-separated allowed frontend origins, e.g. `http://localhost:5173`)
- `MONGODB_URI` (MongoDB Atlas `mongodb+srv://.../concert_booking?retryWrites=true&w=majority` or replica set URI)
- `JWT_SECRET` (strong random string >= 16 chars)
- `HOLD_DURATION_SECONDS` (`300` = 5 minutes)
- `MAX_SEATS_PER_BOOKING` (`6`)
- `WAITING_ROOM_ENABLED` (`false` by default; enable with `WAITING_ROOM_SECRET` for edge queue admission tokens)

---

## 2. MongoDB Replica Set Requirement

MongoDB multi-document ACID transactions (`session.startTransaction()`) **only work on a Replica Set** (or sharded cluster), not on a standalone `mongod` node.

- **MongoDB Atlas (recommended):** Every Atlas cluster is already a replica set out of the box. Use your `mongodb+srv://...` URI with a database name (e.g., `/concert_booking?retryWrites=true&w=majority`).
- **Self-hosted MongoDB:** Start `mongod` with `--replSet rs0`, initialize with `rs.initiate()`, and include `?replicaSet=rs0` in `MONGODB_URI`.

---

## 3. Running & Seeding the Server

Seed an admin user (`admin@concertapp.local` / `AdminPass123!`), demo user (`fan@concertapp.local` / `UserPass123!`), and a 50,000-seat concert (`Neon Horizon World Tour 2026`):
```bash
npm run seed
```

Start the API server:
```bash
npm run dev     # development with nodemon
npm start       # production
```

---

## 4. Testing

Integration, concurrency, and expiration tests use **Vitest**, **Supertest**, and **mongodb-memory-server** (`MongoMemoryReplSet`):
```bash
npm test
```

---

## 5. API Documentation

All endpoints return consistent JSON envelopes:

**Success**
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {}
}
```

**Failure**
```json
{
  "success": false,
  "message": "Readable error message",
  "code": "ERROR_CODE"
}
```

### Auth Endpoints
- `POST /api/auth/register` — `{ name, email, password }` → `201` `{ user, token }`
- `POST /api/auth/login` — `{ email, password }` → `200` `{ user, token }`
- `GET /api/auth/me` (Bearer JWT) → `200` `{ user }`

### Event Endpoints
- `GET /api/events?city=&bookingStatus=&page=1&limit=20` → `200` `{ items, pagination }`
- `GET /api/events/:eventId` → `200` `{ event }`
- `GET /api/events/:eventId/seats?section=&status=&page=1&limit=1000` → `200` `{ eventId, bookingStatus, totalSeats, seats, pagination }`
  - Expired holds (`status === "HELD"` and `holdExpiresAt <= now`) are normalized to `"AVAILABLE"` immediately on read.

### Booking Endpoints (Authenticated)

#### 1. Hold Seats — `POST /api/bookings/hold`
**Request:**
```json
{
  "eventId": "665f1a2b3c4d5e6f7a8b9c0d",
  "seatIds": ["665f1a2b3c4d5e6f7a8b9c11", "665f1a2b3c4d5e6f7a8b9c12"]
}
```
**Response (`201`):**
```json
{
  "success": true,
  "message": "Seats held successfully",
  "data": {
    "bookingId": "665f1b...",
    "holdId": "hold_8c4e...",
    "eventId": "665f1a...",
    "seats": [
      {
        "seatId": "665f1a...",
        "section": "VIP Pit",
        "row": "A",
        "seatNumber": 1,
        "price": 350,
        "status": "HELD",
        "holdExpiresAt": "2026-12-18T12:35:00.000Z"
      }
    ],
    "totalAmount": 700,
    "expiresAt": "2026-12-18T12:35:00.000Z"
  }
}
```

#### 2. Checkout — `POST /api/bookings/checkout`
**Request:**
```json
{
  "holdId": "hold_8c4e...",
  "idempotencyKey": "checkout-req-uuid-1234",
  "demoPaymentMethod": "CARD_SUCCESS"
}
```
Supported `demoPaymentMethod` values: `"CARD_SUCCESS"`, `"UPI_SUCCESS"`, `"WALLET_SUCCESS"`, `"CARD_DECLINED"`.
- **Payment Failure Policy**: If `"CARD_DECLINED"` is simulated, the server responds with `402 PAYMENT_DECLINED`, retains the active hold until `holdExpiresAt` so the user may retry with a valid payment method before expiry, and never confirms the booking.

#### 3. My Bookings — `GET /api/bookings/my-bookings?page=1&limit=20`
Returns the authenticated user's booking history with pagination.

#### 4. Get Booking by ID — `GET /api/bookings/:bookingId`
Owner or `admin` only. Returns `200` `{ booking }` or `403 FORBIDDEN`.

### Admin Endpoints (`role === "admin"`)
- `GET /api/admin/events`
- `POST /api/admin/events`
- `PUT /api/admin/events/:eventId`
- `POST /api/admin/events/:eventId/generate-seats` — `{ sections: [{ name, rows, seatsPerRow, price }] }` (chunked `bulkWrite`)
- `GET /api/admin/events/:eventId/statistics`
- `GET /api/admin/bookings`

### Real-Time Socket.IO Events
Connect with JWT in `auth: { token }`:
- Client emits `event:join` with `eventId` → joins room `event:<eventId>`
- Server emits `seats:updated` to room `event:<eventId>` with sanitized seat states (`seatId`, `section`, `row`, `seatNumber`, `status`, `holdExpiresAt`). No tokens, emails, or payment details are broadcast.

---

## 6. Security Decisions

1. **Password Security**: `bcrypt` with cost factor 12; `passwordHash` has `select: false` and is stripped in `toJSON()`. Login applies constant-time dummy verification when emails do not exist.
2. **Strict Validation & Anti-Mass-Assignment**: All request bodies, query params, and route params are validated via Zod `.strict()` schemas; controllers read only from `req.validated`.
3. **Server-Derived Pricing & Ownership**: Seat prices, `totalAmount`, and `userId` are always computed or read from verified DB records and the JWT principal (`req.user.id`), never from request payloads.
4. **HTTP Hardening & Rate Limiting**: `helmet`, strict `CORS_ORIGIN` allowlist, `64kb` JSON payload cap, and `express-rate-limit` on auth, hold, checkout, and general API routes.

---

## 7. Booking Concurrency Strategy

1. **Zero Read-Then-Write Races**: `holdSeats` executes inside a MongoDB Replica Set ACID transaction (`snapshot` read concern, `majority` write concern) using an atomic `Seat.updateMany` conditional filter matching only `status === 'AVAILABLE'` or expired `HELD` seats (`holdExpiresAt <= now`).
2. **All-or-Nothing Multi-Seat Atomicity**: If `modifiedCount !== seatIds.length`, the transaction aborts immediately and rolls back every seat claim, preventing partial holds.
3. **WriteConflict Retry**: Concurrent transactions colliding on the same seat trigger MongoDB `TransientTransactionError` (`WriteConflict`); the service retries up to 3 times, after which losing callers deterministically receive `409 SEATS_UNAVAILABLE`.
4. **Safe Checkout & Expiry Guard**: Before confirming payment finalization, `finalizeHeldSeatsToSold` atomically checks `holdId`, `heldBy`, `status === 'HELD'`, and `holdExpiresAt > now` inside a transaction. Unique compound indexes on `(userId, idempotencyKey)` and `paymentReference` prevent duplicate charges/bookings.

---

## 8. Architecture Note: Handling 50,000 Seats & 500,000 Visitors in 10 Minutes

- **Edge Queue Waiting Room Hook (`X-Queue-Token`)**: Rather than letting 500,000 arrivals hit MongoDB transactions simultaneously, an edge waiting room admits bursts at a controlled rate with HMAC-verified short-lived admission tokens (`WAITING_ROOM_ENABLED=true`).
- **Stateless Auth & Overload Shedding**: Express nodes use stateless JWT auth and shed excess concurrency cleanly (`503 SERVER_OVERLOADED` + `Retry-After`) via `overloadProtection` before event-loop saturation.
- **In-Memory Event Metadata Cache & Indexed Seat Projections**: Event metadata is cached in-memory with automatic invalidation on admin updates; seat queries use compound indexes (`{ eventId, status, holdExpiresAt }`), `.lean()`, pagination, and minimal field projection to serve 50,000-seat maps without N+1 queries.
- **Write Contention Isolation**: MongoDB Replica Set conditional `updateMany` + transactions isolate write locks strictly to the 1–6 requested seat documents, while chunked `bulkWrite` (5,000 docs/batch) seeds 50,000 seats in seconds without blocking the event loop.
- **Idempotent Hold Cleanup**: The background expiration worker uses conditional atomic MongoDB updates (`status === 'HELD' && holdExpiresAt <= now`) inside transactions so `SOLD` seats can never be released.
