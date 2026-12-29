# Environment Variables Documentation

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env` before running locally or deploying. Never commit real secrets.

## Server (`server/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development`, `test`, or `production` |
| `PORT` | Yes | Express server port (default `5000`) |
| `CLIENT_ORIGIN` | Yes | Allowed CORS origin(s), comma-separated (e.g., `http://localhost:5173`) |
| `API_BASE_URL` | Yes | Base API URL for Swagger/links |
| `MONGODB_URI` | Yes | MongoDB connection string (MongoDB Community or Atlas URI) |
| `JWT_ACCESS_SECRET` | Yes | 16+ char secret signing JWT access tokens |
| `JWT_REFRESH_SECRET` | Yes | 16+ char secret signing JWT refresh tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | Access token TTL (default `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | No | Refresh token TTL (default `7d`) |
| `QR_HMAC_SECRET` | Yes | 16+ char HMAC secret for Moi Card QR token signatures |
| `RATE_LIMIT_WINDOW_MS` | No | Rate limit window in ms (default `900000`) |
| `RATE_LIMIT_MAX_REQUESTS` | No | Max API requests per IP per window (default `300`) |
| `UPLOAD_MAX_FILE_SIZE_MB` | No | Max upload size in MB (default `5`) |
| `UPLOAD_DIR` | No | Safe upload storage directory (default `uploads`) |
| `SEED_ADMIN_NAME` | Bootstrap | Display name for initial CLI Super Admin creation |
| `SEED_ADMIN_EMAIL` | Bootstrap | Email for initial CLI Super Admin creation |
| `SEED_ADMIN_PASSWORD` | Bootstrap | Password (min 10 chars) for initial CLI Super Admin creation |
| `PAYMENT_PROVIDER` | Optional | `razorpay` or `stripe` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | Optional | Authorized Razorpay gateway & webhook HMAC secrets |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Optional | Authorized Stripe gateway & webhook HMAC secrets |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Optional | Nodemailer SMTP credentials for email dispatch |
| `SMS_PROVIDER` / `SMS_API_URL` / `SMS_API_KEY` / `SMS_SENDER_ID` | Optional | Authorized SMS gateway endpoint & key |
| `WHATSAPP_PROVIDER` / `WHATSAPP_API_URL` / `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` | Optional | Authorized WhatsApp Cloud API credentials |

## Client (`client/.env`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | Backend REST URL (`/api/v1` in dev with Vite proxy, or full HTTPS API URL in production) |
| `VITE_APP_NAME` | No | Application display title |
