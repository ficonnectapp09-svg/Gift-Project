# Event Organizer Backend (Node.js + Express.js + MongoDB)

Standalone REST API backend for the **Event Organizer Website**.

## Directory Structure
- `src/config/` — Environment validation (`env.js`), MongoDB connection (`db.js`), Winston logger (`logger.js`)
- `src/models/` — Mongoose schemas (`Organizer`, `OrganizerReferral`, `ReferredFamily`, `Wedding`, `CommissionRule`, `PlatformFeeRule`, `Commission`, `Settlement`, `Payment`, `Notification`, `SupportTicket`, `AuditLog`, `SystemSetting`)
- `src/middleware/` — JWT organizer auth (`authenticateOrganizer`), Zod request validation, rate limiting, secure file upload, error handling
- `src/validators/` — Zod schemas for all inputs
- `src/services/` — Business logic, financial calculations, audit logging
- `src/controllers/` — Express request handlers
- `src/routes/` — REST API route definitions (`/api/v1/organizer-portal/*`)
- `src/jobs/` & `src/integrations/` — Background jobs & external integration adapters
- `tests/` — Vitest + Supertest + `mongodb-memory-server` integration suite

## Setup & Scripts
1. Copy `.env.example` to `.env` and configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_ORIGIN`.
2. Install & run:
```bash
npm install
npm run dev      # Development server with auto-reload (default port 5000)
npm start        # Production server
npm test         # Run integration & security tests
```

## API Endpoints (`/api/v1/organizer-portal`)
- `GET /api/v1/health` — Database & API health check
- **Auth**: `POST /auth/login`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me/password`
- **Dashboard & Profile**: `GET /dashboard`, `GET /profile`, `PUT /profile`, `POST /profile/photo`
- **Referrals & Families**: `GET /referral-code`, `GET /referral-code/validate/:code`, `GET /referrals`, `POST /referrals`, `GET /referrals/:id`, `PATCH /referrals/:id/notes`, `GET /families`
- **Weddings & Onboarding**: `GET /weddings`, `GET /weddings/:id`, `GET /onboarding`
- **Earnings, Commissions, Settlements & Payments**: `GET /earnings`, `GET /commissions`, `GET /commissions/export`, `GET /commissions/:id`, `GET /settlements/balance`, `GET /settlements`, `POST /settlements`, `PATCH /settlements/:id/cancel`, `GET /payments`, `GET /payments/:id`
- **Notifications, Support, Settings & Audit**: `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`, `GET /support`, `POST /support`, `GET /support/:id`, `POST /support/:id/reply`, `GET /settings`, `PUT /settings`, `GET /audit-logs`

## Frontend–Backend Communication
- The React frontend (`../frontend`) connects to `/api/v1` via Vite proxy (`http://localhost:5000`) or `VITE_API_BASE_URL`, sending `Authorization: Bearer <accessToken>` and `withCredentials: true` for refresh cookies.
