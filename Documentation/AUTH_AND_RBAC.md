# Authentication, RBAC & Security Controls

## Authentication Flow
- Passwords are hashed using `bcryptjs` (salt rounds: 12) and excluded from default queries (`select: false`).
- `POST /api/v1/auth/login` verifies `userType === 'admin'`, active account status, and active `AdminRole`.
- Issues short-lived JWT access token (`JWT_ACCESS_EXPIRES_IN=15m`) and refresh token (`JWT_REFRESH_EXPIRES_IN=7d`) via both JSON payload and `httpOnly` `sameSite=lax` cookies.
- Every user holds `tokenVersion`; logging out, password rotation, or suspension increments `tokenVersion` and immediately invalidates all previously issued JWTs.

## Administrative Roles (`admin_roles`)
1. `super_admin` (Super Admin)
2. `admin_manager` (Admin Manager)
3. `finance_admin` (Finance Admin)
4. `operations_admin` (Operations Admin)
5. `support_admin` (Support Admin)
6. `invitation_manager` (Invitation Manager)
7. `collection_manager` (Collection Manager)
8. `reports_viewer` (Reports Viewer)

Permissions follow `module:action` granularity (`73` cataloged permissions in `server/src/constants/permissions.ts`) and support per-user `customPermissions` and `deniedPermissions`.

## Family-Side Isolation & Financial Safeguards
- Bride Family and Groom Family accounts reside in isolated collections (`bride_families`, `groom_families`) with immutable `familySide` fields and `enforceFamilySideRoute` middleware.
- QR tokens are signed using HMAC-SHA256 (`QR_HMAC_SECRET`) and verified in timing-safe fashion; scanning logs `moi_card_scans` only and never creates a payment.
- Completed `moi_transactions` cannot have financial amounts, methods, sides, or statuses silently edited (`409 IMMUTABLE_FINANCIAL_TRANSACTION`).
- `financial_ledger_entries` and `audit_logs` enforce pre-hook immutability against updates and deletes.
