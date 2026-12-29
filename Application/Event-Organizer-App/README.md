# Event Organizer Mobile Application

A dedicated **React Native CLI** mobile application (JavaScript) for **Event Organizers** on the Gift Project.

> **Important:** This project uses **React Native CLI** (`0.89.0`) with native `android/` and `ios/` projects. It does **not** use Expo or Expo-managed workflows, and it is strictly separated from any website frontend, backend, or other role applications.

---

## 1. Tech Stack

- **Framework:** React Native CLI (`0.89.0`), React (`19.3.0`), JavaScript
- **Navigation:** React Navigation v7 (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`)
- **State Management:** Redux Toolkit (`@reduxjs/toolkit`, `react-redux`) + React Context (`ThemeContext`, `NetworkContext`)
- **Networking:** Axios (`axios`) with centralized interceptors, token refresh, and `AbortController` cancellation
- **Secure Storage:** `react-native-keychain` (iOS Keychain / Android Keystore) for auth tokens; `@react-native-async-storage/async-storage` for non-sensitive UI preferences only
- **UI & Charts:** `react-native-svg`, `lucide-react-native`, `react-native-qrcode-svg`
- **Device Capabilities:** `react-native-image-picker`, `@react-native-community/netinfo`, native `Share` API, `react-native-config`

---

## 2. Project Structure

```text
event-organizer-mobile/
├── android/                  # Native Android Gradle project
├── ios/                      # Native iOS Xcode & CocoaPods project
├── src/
│   ├── assets/               # images/, icons/, fonts/
│   ├── components/
│   │   ├── buttons/          # PrimaryButton
│   │   ├── cards/            # StatCard, ListItemCard
│   │   ├── charts/           # BarChartCard (SVG)
│   │   ├── common/           # ScreenWrapper, AppHeader, LoadingState, EmptyState, ErrorState, etc.
│   │   ├── forms/            # FormInput
│   │   └── modals/           # ConfirmModal
│   ├── config/               # env.js (react-native-config wrapper)
│   ├── constants/            # endpoints.js, routes.js, statuses.js
│   ├── context/              # ThemeContext.jsx, NetworkContext.jsx
│   ├── hooks/                # useApiResource.js, useForm.js
│   ├── navigation/           # AuthStack, MainTabs, DashboardStack, ReferralStack, WeddingStack, EarningsStack, ProfileStack, AppNavigator
│   ├── redux/                # store.js & slices/ (authSlice, dashboardSlice, profileSlice, notificationsSlice)
│   ├── screens/
│   │   ├── Auth/             # Splash, Welcome, Login, ForgotPassword, ResetPassword
│   │   ├── Dashboard/        # DashboardScreen
│   │   ├── Profile/          # ProfileScreen, EditProfileScreen
│   │   ├── Referrals/        # ReferralsScreen, ReferralDetailsScreen
│   │   ├── Families/         # FamiliesScreen, FamilyDetailsScreen
│   │   ├── Weddings/         # WeddingsScreen, WeddingDetailsScreen
│   │   ├── Commissions/      # CommissionsScreen, CommissionDetailsScreen
│   │   ├── Earnings/         # EarningsScreen
│   │   ├── Settlements/      # SettlementsScreen, RequestSettlementScreen, SettlementDetailsScreen
│   │   ├── Payments/         # PaymentsScreen, PaymentDetailsScreen
│   │   ├── Notifications/    # NotificationsScreen
│   │   ├── Support/          # SupportListScreen, CreateTicketScreen, TicketDetailsScreen
│   │   └── Settings/         # SettingsScreen, ChangePasswordScreen, LegalInfoScreen
│   ├── services/             # Centralized Axios client & domain API services
│   ├── storage/              # secureStorage.js (Keychain) & preferencesStorage.js (AsyncStorage)
│   ├── styles/               # theme.js (Light & Dark), commonStyles.js
│   ├── utils/                # formatters.js, errorHandler.js
│   ├── validations/          # validators.js
│   └── App.jsx
├── .env.example
├── babel.config.js
├── metro.config.js
├── index.js
├── package.json
└── README.md
```

---

## 3. Environment & Setup

### Prerequisites
- Node.js `>= 22.11.0`
- JDK 17 (for Android)
- Android Studio & Android SDK (Platform 35+ / Build Tools)
- Xcode & CocoaPods (macOS only, for iOS)

### Installation

```bash
cd event-organizer-mobile
npm install
```

### Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set `API_BASE_URL` to your authorized **Event Organizer Backend** URL:
   ```env
   API_BASE_URL=https://your-backend-domain.com/api/v1/organizer
   API_TIMEOUT_MS=15000
   APP_ENV=development
   ENABLE_API_LOGGING=false
   ```

### iOS CocoaPods Installation (macOS)

```bash
cd ios
bundle install
bundle exec pod install
cd ..
```

---

## 4. Event Organizer Backend API Contract

All endpoints are defined in `src/constants/endpoints.js` and scoped strictly to the Event Organizer Backend:

| Module | Method & Endpoint |
| --- | --- |
| Auth | `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh-token`, `GET /auth/session`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/change-password` |
| Dashboard | `GET /dashboard` |
| Profile | `GET /profile`, `PUT /profile`, `POST /profile/photo` |
| Referrals | `GET /referrals/summary`, `GET /referrals`, `GET /referrals/:id` |
| Families | `GET /families`, `GET /families/:id` |
| Weddings | `GET /weddings`, `GET /weddings/:id` |
| Commissions | `GET /commissions/summary`, `GET /commissions`, `GET /commissions/:id` |
| Earnings | `GET /earnings/summary`, `GET /earnings/history` |
| Settlements | `GET /settlements/summary`, `GET /settlements`, `POST /settlements`, `GET /settlements/:id` |
| Payments | `GET /payments`, `GET /payments/:id` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |
| Support | `GET /support/tickets`, `POST /support/tickets`, `GET /support/tickets/:id`, `POST /support/tickets/:id/replies` |
| Settings | `GET /settings/preferences`, `PUT /settings/preferences` |

> **Data Integrity Rule:** No mock production data, fake referrals, or client-side commission calculations exist in this app. Every screen renders loading, empty, error, or live backend-provided data states.

---

## 5. Running the App

Start Metro bundler:
```bash
npm start
```

Run on Android:
```bash
npm run android
```

Run on iOS (macOS):
```bash
npm run ios
```

---

## 6. Build Instructions

### Android Debug APK

```bash
cd android
./gradlew assembleDebug
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Android Release APK

1. Generate a signing keystore (one-time) if you do not have one:
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore my-upload-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Place `my-upload-key.keystore` in `android/app/` and configure signing credentials in `android/gradle.properties` (never commit real keystore passwords).
3. Build the release APK:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
Output: `android/app/build/outputs/apk/release/app-release.apk`

### Android Release AAB (Google Play Store)

```bash
cd android
./gradlew bundleRelease
```
Output: `android/app/build/outputs/bundle/release/app-release.aab`

### iOS Development & Release Build (macOS)

1. Install pods: `cd ios && bundle exec pod install && cd ..`
2. Open `ios/EventOrganizerMobile.xcworkspace` in Xcode.
3. Select your Team & Bundle Identifier under **Signing & Capabilities**.
4. For a release archive: **Product > Archive** in Xcode, then distribute via **App Store Connect** or **Ad Hoc**.

---

## 7. Testing & Troubleshooting

### Run Unit Tests
```bash
npm test -- --watchAll=false
```

### Run Linter
```bash
npm run lint
```

### Common Troubleshooting
- **`API_BASE_URL is not configured`:** Ensure `.env` exists in `event-organizer-mobile/` and rebuild the native app after changing `.env` values (`react-native-config` reads `.env` at build time).
- **Metro cache issues:** Run `npx react-native start --reset-cache`.
- **Android Gradle build cache issues:** Run `cd android && ./gradlew clean`.
- **iOS pod issues:** Run `cd ios && pod deintegrate && bundle exec pod install`.
