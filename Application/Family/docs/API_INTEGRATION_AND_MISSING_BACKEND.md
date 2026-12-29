# Backend Audit & Missing API Contracts (`Website/Super Admin/server`)

## 1. Existing Backend Capabilities Observed

`D:\Marriage Moi Plan\Website\Super Admin\server` already contains the MongoDB models and service-layer foundations for:
- `User` (`userType`: `'admin' | 'organizer' | 'bride_family' | 'groom_family' | 'collection_executive' | 'guest'`, `familySideScope`: `'bride' | 'groom' | null`)
- `Wedding`, `BrideFamily`, `GroomFamily`
- `Guest`
- `MoiCard`, `MoiCardBatch`, `MoiCardScan`
- `MoiTransaction`
- `CollectionExecutive`, `CollectionAssignment`
- `GiftRegistry`, `GiftContribution`, `TravelGoal`, `TravelContribution`
- `Invitation`, `InvitationDispatch`, `InvitationOrder`
- `Notification`, `AuditLog`

## 2. Missing Backend Portal Routes (Requires Approval Before Modifying `Website/Super Admin/server`)

Currently, `auth.routes.ts` only authenticates `admin` users (`authService.loginAdmin` + `requireAdminPortal`), and all domain routes (`guests.routes.ts`, `moiCards.routes.ts`, `moiTransactions.routes.ts`, `gifts.routes.ts`, `travel.routes.ts`, `invitations.routes.ts`, `collectionExecutives.routes.ts`, `reports.routes.ts`) enforce `requireAdminPortal`.

To connect the Family & Collector Mobile App (and future Family Website) to the real backend:

1. **Multi-Role Auth Support** (`/api/v1/auth/login`, `/auth/me`, `/auth/refresh`, `/auth/logout`):
   - Allow `bride_family`, `groom_family`, and `collection_executive` users to authenticate and receive JWTs containing `userType` and `familySideScope`.
   - Add `requireFamilyPortal` and `requireCollectorPortal` middleware in `src/middleware/auth.ts`.
2. **Family Portal Router** (`/api/v1/family-portal`):
   - Scoped strictly by `req.user.familySideScope` and assigned `weddingId`:
   - `GET /dashboard`, `GET|PUT /wedding`
   - `GET|POST /guests`, `GET|PUT|DELETE /guests/:id`, `GET /guests/:id/history`
   - `GET /moi-cards`, `POST /moi-cards/batches`, `POST /moi-cards/:id/assign`, `PATCH /moi-cards/:id/status`
   - `GET /moi-transactions`
   - `GET|POST /collectors`, `PATCH /collectors/:id/status`
   - `GET|POST /gifts`, `GET|POST /gold-gifts`, `GET|POST /honeymoon`
   - `GET /invitations`, `POST /invitations/:id/send`, `GET /rsvp`, `GET /attendance`, `POST /attendance/:guestId/check-in`
   - `GET /reports`
3. **Collector Portal Router** (`/api/v1/collector-portal`):
   - Scoped strictly by authenticated `collection_executive`, assigned `weddingId`, and `familySideScope`:
   - `GET /dashboard`, `GET /wedding`, `GET /profile`
   - `POST /moi-cards/scan` (validates QR HMAC token, wedding, family side, card status, and collector assignment)
   - `GET|POST /moi-transactions` (enforces `X-Idempotency-Key` duplicate protection)
   - `GET /reports/daily`
