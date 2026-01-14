# HamaarMart Backend (HamaarKart)

Production-ready backend for a hyper-local delivery system.

## Tech

- Node.js + Express
- MongoDB + Mongoose
- JWT (access + refresh)
- OTP login (SMS provider integration point)
- Socket.IO realtime events
- Razorpay integration (ready)
- Firebase push notifications (structure ready)

## Setup

1. Install deps

```bash
npm install
```

2. Configure environment

- Copy `.env.example` to `.env`
- Set `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`

3. Run MongoDB locally (or set Atlas URI).

4. Seed demo data

```bash
npm run seed
```

5. Run server

```bash
npm run dev
```

Health check: `GET /health`

## API Base

`/api/v1`

## Auth

- `POST /api/v1/auth/send-otp` `{ phone, role? }`
- `POST /api/v1/auth/verify-otp` `{ phone, otp }` → returns `{ accessToken, refreshToken }`
- `GET /api/v1/auth/me` (Bearer access token)
- `POST /api/v1/auth/logout` `{ refreshToken }`

Note: for local/dev, set `RETURN_OTP_IN_RESPONSE=true` to get OTP in response.

## Roles

- CUSTOMER
- SHOP_OWNER
- DELIVERY_BOY
- ADMIN

Role-based access enforced via middleware.

## Realtime (Socket.IO)

Client connects with:

- `auth: { token: "Bearer <accessToken>" }` or header `Authorization: Bearer <accessToken>`

Server joins rooms:

- `user:<userId>`
- `shop:<shopId>` (shop owners)

Events currently emitted:

- `order_placed`
- `order_accepted`
- `order_assigned`
- `out_for_delivery`
- `delivered`

## Payments

- `POST /api/v1/payments/create-order` (Razorpay order create)
- `POST /api/v1/payments/verify` (signature verification)
- `POST /api/v1/payments/webhook` (structure ready)

## Postman

Import the collection in `postman/HamaarMart.postman_collection.json`.

## Running tests

Tests use Jest + Supertest + mongodb-memory-server (no real MongoDB needed).

```bash
npm test
```

## Notes

- This backend is frontend-agnostic: customer app, shop panel, delivery app, admin panel can plug in via JWT.
- OTP SMS sending is stubbed (integration point in `src/controllers/authController.js`).
