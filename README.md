# Gift Project

Centralized multi-portal Wedding Planning & Digital Moi Management platform.

## Directory Structure

```text
Gift Project/
├── Application/
│   ├── Event-Organizer-App/   # React Native CLI mobile app
│   ├── Family/                # React Native CLI mobile app (4 roles)
│   └── Other-Mobile-Apps/
├── Website/
│   ├── Event-Organizer/       # React + Vite + Tailwind (port 5174)
│   ├── Family-Website/        # React + Vite + Tailwind (port 5175)
│   ├── Super-Admin/client/    # React + Vite + Tailwind (port 5173)
│   └── Other-Websites/
├── Backend/                   # Centralized Express + MongoDB API (port 5000)
├── Documentation/             # API, RBAC, schema & legacy notes
├── AGENT.md
└── README.md
```

## Quick Start

1. **Start Centralized Backend** (`http://localhost:5000`):
   ```bash
   cd "D:\Gift Project\Backend" && npm start
   ```
2. **Start Websites** (each proxies `/api` → `http://localhost:5000`):
   - Super Admin (`5173`): `cd "D:\Gift Project\Website\Super-Admin\client" && npm run dev`
   - Event Organizer (`5174`): `cd "D:\Gift Project\Website\Event-Organizer" && npm run dev`
   - Family Website (`5175`): `cd "D:\Gift Project\Website\Family-Website" && npm run dev`
3. **Run Mobile Apps**:
   - Event Organizer: `cd "D:\Gift Project\Application\Event-Organizer-App" && npx react-native run-android`
   - Family App: `cd "D:\Gift Project\Application\Family" && npx react-native run-android`
