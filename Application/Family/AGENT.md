# AGENT.md — Gift Project (Family App)

## 1. Application Root & Single-App Architecture

- **Root Directory**: `D:\Gift Project\Application\Family`
- **Single React Native CLI App** supporting four backend-authoritative roles via 5 navigators:
  - `AuthNavigator` (Splash, 5-step Onboarding, Role Selection, Login, 6-digit OTP Verification, Forgot/Reset Password)
  - `BrideFamilyNavigator` (`bride_family` — Deep Burgundy & Champagne Gold)
  - `GroomFamilyNavigator` (`groom_family` — Deep Emerald Green & Antique Gold)
  - `BrideCollectorNavigator` (`bride_collector` — Burgundy & Gold + Center QR Scan Tab)
  - `GroomCollectorNavigator` (`groom_collector` — Emerald Green & Gold + Center QR Scan Tab)

## 2. Design System & Reusable Components

- Central theme configuration in `src/theme/theme.js` (`buildTheme(mode, familySide)`) supporting Light & Dark modes for both Bride (Burgundy) and Groom (Emerald) sides.
- Reusable UI kit in `src/components/`: `FamilyLogo`, `AppHeader`, `WeddingProfileCard`, `DashboardMetricCard`, `CollectionSummaryCard`, `MoiCardPreview`, `QRScannerFrame`, `BottomTabBar`, `AmountInput`, `FilterBottomSheet`, `DateRangePicker`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `ConfirmModal`, and `DomainCards`.

## 3. Shared Backend, Security & Data Isolation

- Connects exclusively to the existing Wedding Platform backend (`Website/Super Admin/server`) and MongoDB database.
- Never trust client-supplied `role`, `weddingId`, `familySideScope`, `collectorId`, or transaction `status`.
- Access & Refresh tokens are stored in `react-native-keychain`; non-sensitive UI preferences are stored in `AsyncStorage`.
- Offline mode disables final Moi submission (`NetworkContext`) and collector submissions attach `X-Idempotency-Key` headers.
