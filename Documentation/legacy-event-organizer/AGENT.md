# AGENT.md
# EVENT ORGANIZER – GLOBAL DEVELOPMENT RULES

## 1. Three-Project Architecture

The Event Organizer platform consists of three independent codebases operating as **ONE unified product**:

1. `Event Organizer/frontend/` – React.js Website Frontend
2. `Application/Event organizer-App/` – React Native CLI Mobile Application (`mobile/`)
3. `Event Organizer/backend/` – Shared Node.js + Express.js + MongoDB Backend (`backend/`)

Each project maintains its own source files, dependencies, configurations, and `package.json`.

## 2. One Shared Backend & No Duplicate Backend Rule

- There is **ONLY ONE** Event Organizer Backend (`Event Organizer/backend/`).
- Never create a separate mobile backend or a duplicate website backend.
- Never duplicate API controllers, business logic, database models, or financial calculations across clients.

## 3. One Shared Database & Database Protection Rules

- Both Website and Mobile connect to the **same MongoDB database** through the shared backend.
- Never create a separate mobile database or duplicate organizer/financial records.
- Perform a read-only audit before modifying database schemas.
- Never delete, clear, migrate, or modify existing database data or change database configuration without explicit approval.
- Do not configure AWS or cloud infrastructure without explicit authorization.

## 4. Common API Contract & Single Source of Truth

- Base Path: `/api/v1/organizer-portal` (configured via `.env` — never hardcoded).
- The shared backend is the authoritative source for authentication, authorization, profile, referrals, families, weddings, commission calculations, earnings, settlements, payments, notifications, support tickets, and audit logs.
- Both clients must use consistent request/response contracts, error handling, and permissions.

## 5. Shared Authentication

- Both Website and Mobile authenticate against the same backend (`/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me`, `/auth/forgot-password`, `/auth/reset-password`).
- Both access the same organizer account and enforce `approvalStatus === 'approved'` and `isActive === true` on the backend.
- Tokens are stored using platform-appropriate secure storage (`sessionStorage`/cookies on Web, `react-native-keychain` on Mobile).

## 6. Website–Mobile Workflow Synchronization

Every workflow, business rule, validation, permission, and feature changed in the Website must be reflected in the Mobile App, and vice versa:
1. Audit Website, Mobile, and Backend implementations.
2. Identify all affected screens, APIs, validations, permissions, and models.
3. Implement changes consistently across all affected layers.
4. Verify both clients follow the same workflow and display consistent backend data.
5. Test on Backend, Website, and Mobile App.
6. Update documentation.

## 7. Cross-Platform Testing & Mandatory Checklist

Before completing any Event Organizer task:
- [ ] Website updated and tested (`npm test`, `npm run build`).
- [ ] Backend updated and tested (`npm test`).
- [ ] Mobile App updated and tested (`npm test`).
- [ ] Shared login and data synchronization verified against the real backend.
- [ ] No mock/hardcoded production data, credentials, or URLs.
- [ ] Documentation (`AGENT.md`, `README.md`, `.env.example`) updated.
