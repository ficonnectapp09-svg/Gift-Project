# Gift Project — Super Admin Website (MERN Stack)

Production-grade **Super Admin Website** built exclusively for the Wedding Planning & Moi Management platform using **MongoDB, Express.js, React.js, Node.js, TypeScript, and Tailwind CSS**.

## Implemented Modules (19 Modules + 13-Tab Wedding Workspace)
1. **Dashboard** — 17 live MongoDB-aggregated KPIs and 8 Recharts analytics charts with date & status filtering.
2. **Wedding Management** — Full CRUD, approval workflow, referral auto-linking, and 13-tab wedding operational workspace (`Overview`, `Bride Family`, `Groom Family`, `Guests`, `Moi Cards`, `Moi Transactions`, `Gift Registry`, `Travel Sponsorship`, `Invitations`, `Collections`, `Finance`, `Reports`, `Activity History`).
3. **Organizer Management** — Registration, approval, unique referral codes, referred wedding tracking, and dynamic backend `CommissionRule` calculations (zero hardcoded commercial amounts).
4. **Bride Family Management** — Isolated `bride_families` collection and `/api/v1/bride-families` scope.
5. **Groom Family Management** — Isolated `groom_families` collection and `/api/v1/groom-families` scope.
6. **Guest Management** — Guest CRUD, wedding & family-side isolation, RSVP, attendance, contribution history, and CSV export.
7. **Moi Card Management** — Side-colored templates, batch serial generation, HMAC-SHA256 QR tokens, print-ready sheets, lost/replacement tracking, and scan verification logs (scanning never auto-creates payments).
8. **Moi Transactions** — Digital, QR, cash, physical, and approved contribution types with immutable completed-transaction guards, reconciliation, and CSV export.
9. **Gift Registry** — Categories, vendors, products, family registries, partial/full multi-contributor sponsorship, and fulfillment tracking.
10. **Travel Sponsorship** — Domestic/international honeymoon, open-date travel, and family trips; confirmed-eligible-only remaining balance calculation, booking, cancellation, and refunds.
11. **Invitation Management** — Digital/physical templates, design approval, print orders, bulk CSV address upload, courier tracking, and configurable `7d`, `4d`, `1d`, `0d` reminders via configured Email/SMS/WhatsApp adapters.
12. **Collection Executive Management** — Executive accounts, wedding/side permissions, cash submission acknowledgements, and daily reports.
13. **Finance & Settlements** — Platform fee rules, commission rules, HMAC-verified payment webhooks (Razorpay/Stripe), internal ledger vs. confirmed bank payout separation (UTR required), refunds, and reconciliation.
14. **Reports & Analytics** — 14 domain reports with live preview and CSV, Excel (`.xlsx`), and PDF downloads.
15. **Notifications** — Delivery tracking and multi-channel dispatch.
16. **Support Management** — Ticketing, assignments, priority, internal notes, escalations, and resolution history.
17. **User & Access Management** — 8 administrative roles + custom roles and granular permission enforcement.
18. **Platform Settings** — Versioned configuration settings with change history.
19. **Audit Logs** — Immutable append-only audit trail.

## Documentation Index
- [Technical Audit Report](docs/AUDIT_REPORT.md)
- [Database Schema Documentation (40 Collections)](docs/DATABASE_SCHEMA.md)
- [API Documentation & OpenAPI](docs/API_DOCUMENTATION.md)
- [Authentication & RBAC](docs/AUTH_AND_RBAC.md)
- [Environment Variables Guide](docs/ENVIRONMENT_VARIABLES.md)
- [Setup & Deployment Instructions](docs/SETUP_AND_DEPLOYMENT.md)
