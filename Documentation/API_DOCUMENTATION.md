# REST API Documentation

- **Base URL:** `/api/v1`
- **Live Interactive Swagger UI:** `GET /api/docs`
- **OpenAPI 3.0 JSON Spec:** `GET /api/docs/openapi.json`

## Authentication Header
Include JWT Bearer token obtained from `POST /api/v1/auth/login` (or rely on HTTP-only `accessToken` cookie):
```http
Authorization: Bearer <accessToken>
```

## Endpoint Groups
- **Health:** `GET /api/v1/health`
- **Auth:** `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me/password`
- **Dashboard:** `GET /dashboard/summary?startDate=&endDate=&status=`
- **Weddings:** `GET/POST /weddings`, `PUT/DELETE /weddings/:id`, `PATCH /weddings/:id/approval`, `GET /weddings/:id/workspace?tab=`
- **Organizers:** `GET/POST /organizers`, `GET/PUT /organizers/:id`, `PATCH /organizers/:id/approval`, `POST /organizers/weddings/:weddingId/evaluate-commission`
- **Bride Families (Isolated):** `GET/POST /bride-families`, `GET/PUT /bride-families/:id`, `PATCH /bride-families/:id/approval`, `POST /bride-families/:id/assign-wedding`
- **Groom Families (Isolated):** `GET/POST /groom-families`, `GET/PUT /groom-families/:id`, `PATCH /groom-families/:id/approval`, `POST /groom-families/:id/assign-wedding`
- **Guests:** `GET/POST /guests`, `GET /guests/export`, `GET /guests/:id/history`, `PUT/DELETE /guests/:id`
- **Moi Cards:** `GET /moi-cards`, `GET/POST /moi-cards/batches`, `GET /moi-cards/batches/:id/print-sheet`, `GET /moi-cards/scans`, `POST /moi-cards/scan`, `PATCH /moi-cards/:id/status`, `POST /moi-cards/:id/replace`
- **Moi Transactions:** `GET/POST /moi-transactions`, `GET /moi-transactions/export`, `PATCH /moi-transactions/:id`
- **Gifts:** `GET/POST /gifts/categories`, `GET/POST /gifts/vendors`, `GET/POST /gifts/products`, `GET/POST /gifts/registries`, `GET /gifts/contributions`, `POST /gifts/registries/:id/contributions`, `PATCH /gifts/registries/:id/fulfillment`
- **Travel:** `GET/POST /travel/partners`, `GET/POST /travel/packages`, `GET/POST /travel/goals`, `GET /travel/contributions`, `POST /travel/goals/:id/contributions`, `PATCH /travel/goals/:id/booking`
- **Invitations:** `GET/POST /invitations`, `PATCH /invitations/:id/design-approval`, `GET /invitations/orders`, `POST /invitations/:id/orders`, `POST /invitations/:id/bulk-addresses`, `GET /invitations/dispatches`, `POST /invitations/:id/dispatch`, `PATCH /invitations/dispatches/:dispatchId/status`, `POST /invitations/reminders/process`
- **Collection Executives:** `GET/POST /collection-executives`, `PUT /collection-executives/:id`, `GET/POST /collection-executives/assignments`, `PATCH /collection-executives/assignments/:assignmentId/acknowledge`, `GET /collection-executives/:id/daily-report`
- **Finance & Webhooks:** `POST /finance/webhooks/:provider` (HMAC verified), `GET /finance/overview`, `GET/POST /finance/commission-rules`, `GET/POST /finance/platform-fee-rules`, `GET/POST /finance/settlement-requests`, `PATCH /finance/settlement-requests/:id/review`, `GET /finance/settlement-records`, `PATCH /finance/settlement-records/:id/bank-payout`, `GET/POST /finance/refunds`, `PATCH /finance/refunds/:id/process`, `GET/POST /finance/reconciliations`, `GET /finance/ledger`
- **Reports:** `GET /reports/:reportType`, `GET /reports/:reportType/export?format=csv|xlsx|pdf`
- **Notifications:** `GET/POST /notifications`, `PATCH /notifications/:id/read`
- **Support:** `GET/POST /support`, `PATCH /support/:id`
- **Users & RBAC:** `GET/POST /users`, `PUT /users/:id`, `GET /users/roles-permissions`, `POST /users/roles`, `PUT /users/roles/:roleId`
- **Settings:** `GET /settings`, `PUT /settings/:settingKey`
- **Audit Logs:** `GET /audit-logs`
