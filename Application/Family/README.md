# Wedding Family Management & Digital Moi Collection App

React Native CLI (`0.89.0`) mobile application for Indian wedding family management and digital Moi collection, supporting four roles inside one application:

1. **Bride Family**
2. **Groom Family**
3. **Bride Moi Collector**
4. **Groom Moi Collector**

## Project Structure

- `src/config/` — Environment configuration (`react-native-config`)
- `src/constants/` — Roles, routes, API endpoints, status mappings
- `src/theme/` & `src/context/` — Deep Maroon, Champagne Gold & Ivory design system with Light, Dark, and System modes + Network connectivity context
- `src/storage/` — Keychain secure token storage & AsyncStorage preferences
- `src/services/` — Axios API client with single-flight refresh + `authService`, `familyService`, `collectorService`, `notificationService`
- `src/store/` — Redux Toolkit store & slices
- `src/components/` — Reusable headers, cards, charts, inputs, buttons, search, filters, modals
- `src/screens/Auth/` — Splash, Welcome, Login, Forgot/Reset Password
- `src/screens/Family/` — Bride & Groom Family Dashboard, Wedding Profile, Guests, Moi Cards, Moi Collections, Collectors, Gifts/Gold/Honeymoon, Invitations/RSVP/Attendance, Reports, More
- `src/screens/Collector/` — Collector Dashboard, QR Scanner & Backend Verification, Collection Entry, Confirmation, History, Daily Reports, Profile
- `src/navigation/` — Role-based navigators (`AuthStack`, `FamilyTabs`, `CollectorTabs`)
- `docs/API_INTEGRATION_AND_MISSING_BACKEND.md` — Backend audit & missing portal endpoint contracts

## Setup & Run

```bash
cd "D:\Gift Project\Application\Family"
npm install
npm test
npm run lint
npx react-native run-android
```

Copy `.env.example` to `.env` and set `API_BASE_URL` to your Wedding Platform backend URL (e.g., `http://10.0.2.2:5000/api/v1` for Android emulator or `http://localhost:5000/api/v1` with `adb reverse tcp:5000 tcp:5000`).
