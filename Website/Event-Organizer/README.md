# Gift Project — Event Organizer Website

Independent **Event Organizer Portal** built with React.js, TypeScript, Tailwind CSS, React Router, Axios, React Hook Form, and Recharts. Connects directly to the centralized Node.js + Express.js backend and MongoDB database (`Super Admin/server`).

## Features
- **Authentication**: Email/mobile + password login, forgot/reset password, JWT refresh rotation, and active/approved organizer verification.
- **Dashboard**: 14 live MongoDB-aggregated KPIs, 4 Recharts analytics charts, date/status filters, and recent activity feed.
- **My Profile & Referral Code**: View/edit permitted profile & payout bank details, upload profile photo, change password, copy/share referral link, and display backend-generated QR code.
- **Family Referrals, Weddings & Onboarding**: Submit referrals (with duplicate prevention), add follow-up notes, monitor referred weddings, and track 10-stage onboarding progress.
- **Earnings, Commissions, Settlements & Payments**: Backend-calculated commission breakdown, filterable commission history with CSV export, settlement request submission/cancellation with balance & duplicate guards, and bank payout/UTR history.
- **Notifications, Support & Settings**: In-app notification center, organizer-scoped support ticketing with replies, notification preferences, and logout from all devices.

## Environment Configuration
Copy `.env.example` to `.env`:
```env
VITE_API_BASE_URL=/api/v1
VITE_APP_NAME=Wedding Moi Event Organizer
```
Ensure the centralized backend (`Super Admin/server/.env`) includes `http://localhost:5174` in `CLIENT_ORIGIN`.

## Setup & Scripts
```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:5174 (proxies /api & /uploads to :5000)
npm test         # Runs Vitest unit tests
npm run build    # Runs TypeScript check and Vite production build
```
