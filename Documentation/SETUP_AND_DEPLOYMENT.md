# Setup & Deployment Instructions

## Prerequisites
- Node.js `v20+` (verified on `v24.15.0`)
- npm `v10+` (verified on `12.2.0`)
- MongoDB `7.0+` (MongoDB Atlas cluster or local MongoDB Community Server)

## Local Setup
1. **Install dependencies:**
   ```bash
   npm --prefix server install
   npm --prefix client install
   ```
2. **Configure environment files:**
   - Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `QR_HMAC_SECRET`, and (for initial setup) `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD`.
   - Copy `client/.env.example` to `client/.env`.
3. **Bootstrap RBAC Permissions, Roles & Initial Super Admin:**
   ```bash
   npm run seed:init
   ```
   *(Idempotent: initializes the 73 permissions, 8 administrative roles, default settings, and creates the Super Admin account if `SEED_ADMIN_EMAIL` & `SEED_ADMIN_PASSWORD` are set.)*
4. **Run Development Servers:**
   ```bash
   npm run dev:server
   npm run dev:client
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000/api/v1`
   - Swagger Docs: `http://localhost:5000/api/docs`

## Running Tests & Production Builds
```bash
npm run build
npm test
```

## Production Deployment Notes
1. Set `NODE_ENV=production` and strong 64-character random secrets in `server/.env`.
2. Build both projects: `npm run build` (outputs `server/dist/` and `client/dist/`).
3. Start the API process with a process manager (`pm2 start server/dist/server.js` or container entrypoint) behind HTTPS reverse proxy (Nginx/ALB/Cloudflare) forwarding `/api/*` to port `5000` and serving `client/dist/` static assets with SPA fallback to `index.html`.
4. Ensure webhook raw body preservation and restrict `CLIENT_ORIGIN` strictly to your deployed Super Admin domain.
