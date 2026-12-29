# AGENT.md — Family Website (Gift Project)

## 1. Architecture & Directory

- **Location**: `D:\Gift Project\Website\Family-Website`
- **Single React + Tailwind Web App** serving backend-authoritative RBAC roles:
  1. `bride_family` — Deep Burgundy, Champagne Gold & Ivory (`/family/*`)
  2. `groom_family` — Deep Emerald Green, Antique Gold & Ivory (`/family/*`)
  3. `host_family` — Single-family celebration role (`/family/*`)
  4. `bride_collector` / `groom_collector` / `host_collector` (`/collector/*`)
  5. Public Event Greeting & Contribution Page (`/greet/:slug`)

## 2. RBAC & Security Rules

- Role and permissions are determined exclusively by `/api/v1/auth/login` and `/api/v1/auth/me`.
- Protected routes (`ProtectedRoute`) enforce role membership and redirect unauthorized actors to `/unauthorized`.
- Family data isolation is enforced by `D:\Gift Project\Backend` on `/api/v1/family-portal` and `/api/v1/collector-portal`.
- Single reusable collection QR per family event (`/api/v1/public/events/:slug`) never exposes private family bank details or contributor records publicly.

## 3. Shared Backend

- Connects to the centralized backend (`D:\Gift Project\Backend`, `http://localhost:5000/api/v1` via Vite proxy `/api`).
- Never create a separate backend or database.
