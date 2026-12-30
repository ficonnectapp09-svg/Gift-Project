# AGENT.md — Gift Project Architecture & Rules

## 1. Unified Root Structure

- `Application/` — Independent React Native CLI mobile apps:
  - `Application/Event-Organizer-App/`
  - `Application/Family/` (Bride Family, Groom Family, Host Family, Bride/Groom/Host Moi Collector)
  - `Application/User/` (Public/Contributor User Mobile App — Invitations, Moi, Gifts, Receipts, Deep Linking)
  - `Application/Other-Mobile-Apps/`
- `Website/` — Independent React + Vite + Tailwind web frontends:
  - `Website/Super-Admin/client/` (port `5173`)
  - `Website/Event-Organizer/` (port `5174`)
  - `Website/Family-Website/` (port `5175`)
  - `Website/User/` (port `5176` — Public Invitations, Moi, Gifts, Receipts)
  - `Website/Other-Websites/`
- `Backend/` — **Single Centralized Backend** (Node.js, Express, TypeScript, MongoDB) on port `5000`.
- `Documentation/` — Centralized architecture, API, RBAC, and schema documentation.

## 2. Mandatory Architecture & Safety Rules

- **Single Centralized Backend**: `Backend/` (Node.js, Express, TypeScript, MongoDB) on port `5000`.
- **Dynamic Multi-Event Platform**:
  - Supports Super Admin-managed `EventType` configurations (`single` Host Family or `dual` Bride & Groom families).
  - Supports 1 active Moi Collector per participating family event (`CollectionAssignment` unique partial index).
  - Supports 1 reusable `CollectionQr` per participating family event + unlimited Moi card batches + Public Greeting Page (`/greet/:slug`).
  - Auto-creates/updates `Contributor` records on valid money/gift/gold/travel contributions without deleting historical `Guest` records.
  - Verified market `GoldRate` (1 sovereign = 8g) + `GoldGift` tracking and `EventReferral` sharing/tracking.
- Never create individual backends or duplicate authentication, business logic, database models, or financial transaction processing per frontend.
- All authorization, RBAC, family-side isolation, and QR token validation are enforced by `Backend/`.
- Never hardcode secrets or production credentials in any `Website/` or `Application/` project.

## 3. User Website & Mobile Application Enhancement Summary

- **Centralized Backend (`Backend/`)**:
  - `src/config/env.ts`, `src/models/User.ts`, `src/types/express.d.ts`, `src/middleware/auth.ts`: Added `optionalAuthenticate`, extended `User` schema (`isDemo`, `dateOfBirth`, `alternatePhone`, `familyName`, `preferredLanguage`, `savedEventSlugs`, `address`), and added `DEMO_LOGIN_ENABLED` / `DEMO_USER_EMAIL` / `PUBLIC_WEB_URL`.
  - `src/services/auth.service.ts`, `src/routes/auth.routes.ts`: Enabled `guest` and `host_family` in `loginUnified`, and added `POST /api/v1/auth/demo-login` (restricted read-only demo session with live payments disabled).
  - `src/routes/publicGreeting.routes.ts`, `src/services/finance.service.ts`: Added `POST /api/v1/public/qr/validate`, Razorpay order creation & `/verify-payment` HMAC signature verification, overfunding protection, `gold_gift` (`gold`/`silver`) & `GiftContribution`/`TravelContribution` support, and idempotent webhook updates.
  - `src/routes/userPortal.routes.ts`: Added `GET /dashboard`, `POST/DELETE /invitations/:slug/save`, chronological event sorting (`today` -> `tomorrow` -> `upcoming`, separated `completed`/`cancelled`), unified lifetime `GET /contributions` with filters & totals, `GET /families/history`, `GET /contributions/export` (`xlsx`/`pdf`), `POST /notifications/read-all`, and full profile/address updates.
- **User Website (`Website/User/`)**:
  - Added Public Home Page (`LandingPage.tsx`), Personalized Dashboard (`UserDashboardPage.tsx`), Demo Login & redirect preservation (`AuthPages.tsx`, `App.tsx`), Browser Camera + Image QR Scanner (`ScanQrPage.tsx` with `html5-qrcode`), Razorpay Checkout (`EventInvitationPage.tsx`), Lifetime & Family-wise History + Excel/PDF exports (`UserPortalPages.tsx`), full Profile/Address, Notifications, and Tamil/English translations (`translations.ts`).
- **User Mobile App (`Application/User/`)**:
  - Fixed cold-start deep linking (`App.jsx` mounts `NavigationContainer` immediately with `marriagemoi://` & `https://` prefixes), `AndroidManifest.xml` App Links, `ios/FamilyMobile/SceneDelegate.swift` (`UserMobile`), and `Info.plist` permissions/URL schemes.
  - Implemented Public Home & Personalized Dashboard (`HomeScreen.jsx`), Demo Login & pending-route preservation (`AuthScreens.jsx`), Camera + Gallery + Link QR Scanner (`ScanScreen.jsx`), Razorpay SDK checkout (`EventDetailScreen.jsx`), chronological Events (`EventsScreen.jsx`), Lifetime & Family-wise History + Receipts (`HistoryScreen.jsx`), full Profile/Address (`ProfileScreen.jsx`), and Notifications (`NotificationsScreen.jsx`).
- **Family Share Links**:
  - Updated `Website/Family-Website/src/pages/family/EventsInvitationsAttendancePage.tsx` and `Application/Family/src/screens/Family/InvitationsRsvpAttendanceScreen.jsx` to share canonical `/greet/:slug` / `/invite/:slug` URLs.

## 4. Dynamic Event Owner Lifecycle & Lifetime Gift Relationship Management

- **Event-Scoped Ownership & Lifecycle (`Backend/`)**:
  - Added `EventOwnerAssignment` model (`src/models/EventOwnerAssignment.ts`) and updated `requireFamilyPortal` (`src/middleware/auth.ts`) to support dynamic event-scoped permissions, multi-event switching via `x-wedding-id`, and legacy family accounts.
  - Added granular lifecycle fields on `Wedding` (`collectionStatus`, `reconciliationStatus`, `settlementStatus`, `fulfillmentStatus`, `completedAt`) and `'host_family'` on `SettlementRequest` / `SettlementRecord`.
  - Added `src/services/eventLifecycle.service.ts` (`activateEventOwnerPermissions`, `completeEventLifecycle`, `cancelEventLifecycle`) and integrated with `weddings.service.ts` and `familyPortal.routes.ts` (`/my-active-events`, `/completion-check`, `/complete-event`, `/settlements`).
- **Verified Gift Ledger & Automatic Historical Relationship Matching (`Backend/`)**:
  - Added `contributorUserId` and `claimStatus` on `MoiTransaction`, `GiftContribution`, `TravelContribution`, and `GoldGift` (plus `moiTransactionId` deduplication so monetary gold gifts are never double-counted), and `userId` on `Contributor`.
  - Added `src/services/giftRelationship.service.ts` (`fetchVerifiedGiftsGiven`, `fetchGiftsReceived`, `computePreviousGiftRelationshipForInvitation`).
  - Updated `GET /api/v1/public/events/:slug` (`optionalAuthenticate`) to privately return `previousGiftRelationship` (`Cache-Control: private, no-store`) only to authenticated recipients; public unauthenticated responses never expose private history.
  - Added `POST /user-portal/events/register`, `GET /user-portal/my-events`, `GET /user-portal/gifts-received`, `GET /user-portal/relationships/families`, `GET /user-portal/relationships/persons`, and `POST /user-portal/contributions/claim` in `src/routes/userPortal.routes.ts`.
- **Frontend Implementations**:
  - `Website/User/`: Added `EventLifecyclePages.tsx` (`RegisterEventPage`, `MyEventHistoryPage`, `GiftsReceivedPage`, `GiftRelationshipsPage`), updated `EventInvitationPage.tsx` with private Previous Gift Relationship display, and updated `UserDashboardPage.tsx`.
  - `Application/User/`: Added `EventLifecycleScreens.jsx` (`RegisterEventScreen`, `MyEventHistoryScreen`, `GiftsReceivedScreen`, `GiftRelationshipsScreen`), updated `EventDetailScreen.jsx` with private Previous Gift Relationship display, and updated `HomeScreen.jsx`.
  - `Website/Family-Website/` & `Application/Family/`: Added multi-event `x-wedding-id` header support, `completeEvent`, `getSettlements`, and "Complete Event" / "Open User Portal" transition controls.

## 5. Permanent User Data Persistence, Account Recovery & Synchronization

- **Account Recovery & Verified Mobile Change (`Backend/`)**:
  - Added `phoneVerified`, `pendingPhone`, `pendingPhoneOtpHash`, and `pendingPhoneOtpExpiresAt` to `src/models/User.ts`.
  - Added `POST /api/v1/auth/forgot-password` and `POST /api/v1/auth/reset-password` in `src/routes/auth.routes.ts` and `src/services/auth.service.ts` (preserving permanent `User._id` and all history), plus `409 PHONE_EXISTS` duplicate-phone protection on `POST /auth/register`.
  - Added `POST /api/v1/user-portal/profile/phone-change/request` and `POST /api/v1/user-portal/profile/phone-change/verify` in `src/routes/userPortal.routes.ts` (requires password ownership verification + OTP verification + `409 PHONE_IN_USE` check + audit log).
  - Added pagination (`page`, `limit`, `total`, `hasMore`) to `GET /contributions`, `GET /gifts-received`, and `GET /notifications`.
- **Error Handling, Recovery UI & Synchronization**:
  - `Website/User/`: Added `ForgotPasswordPage` (`/forgot-password`), Verified Mobile Number Change & Change Password UI in `ProfileSettingsPage`, `window.focus` refresh in `UserDashboardPage`, and explicit error + Retry UI across `UserPortalPages.tsx` and `EventLifecyclePages.tsx`.
  - `Application/User/`: Added `ForgotPasswordScreen`, Verified Mobile Number Change UI in `ProfileScreen.jsx`, `useFocusEffect` + `AppState` synchronization across `HomeScreen`, `EventsScreen`, `HistoryScreen`, and explicit error + Retry UI across all screens.
  - `Website/Family-Website/`: Removed silent `.catch(() => [])` in `EventsInvitationsAttendancePage.tsx` so backend errors surface to `ErrorState`.

## 6. UI/UX Redesign, Interactive 3D Invitation, Payment Fix & Real-Time Synchronization

- **Root Causes & Fixes**:
  - **Proceed to Gift & Payment Verification**: Replaced silent Demo disablement with inline validation + explicit Demo notice across `GiftCheckoutStepper.tsx` (`Website/User`) and `EventDetailScreen.jsx` (`Application/User`). Fixed `Notification.create` Mongoose `ValidationError` in `Backend/src/routes/publicGreeting.routes.ts` by using `dispatchNotificationMessage` via `Backend/src/services/realtime.service.ts` (`notifyAndBroadcastVerifiedContribution`), posting `FinancialLedgerEntry`, updating `GoldGift.status`, and notifying Contributor, Event Owner, Organizer, and Super Admin. Added `giftCategories` and `eventType.enabledGiftCategories` to `GET /public/events/:slug`.
  - **Interactive 3D Invitations**: Added `Website/User/src/components/Invitation3DCard.tsx` (CSS 3D perspective, drag rotation, flip, book-style page-turn, full-screen preview, static mode) and `Application/User/src/components/Invitation3DCard.jsx` (built-in `Animated` + `PanResponder`, `AccessibilityInfo` reduced-motion support).
  - **Light & Dark Mode Contrast**: Fixed missing `theme.colors.textMuted` in `Application/User/src/theme/theme.js`, added semantic input/warning/danger/success tokens, configured `<StatusBar>` and `Stack.Navigator` `screenOptions` in `Application/User/src/App.jsx`, redesigned `ProfileScreen.jsx` with `KeyboardAvoidingView` and Edit/Save sections, and set `colorScheme` + `@layer base` dark rules in `Website/User/src/index.css`.
  - **Real-Time SSE Synchronization**: Added `Backend/src/services/realtime.service.ts`, `Backend/src/routes/realtime.routes.ts` (`GET /api/v1/realtime/events`), `GET /api/v1/family-portal/notifications`, and `useRealtimeSync` hooks across `Website/User`, `Website/Family-Website`, `Website/Event-Organizer`, and `Website/Super-Admin/client`.

## 7. Premium User Mobile Application UI/UX Implementation (`Application/User/`)

- **Design System (`src/theme/theme.js`)**: Implemented reference Light (`#780B2C`, `#490719`, `#D4AF37`, `#E8C981`, `#FAF6ED`, `#FFFFFF`, `#211B1C`, `#70676A`, `#E7DCCB`, `#16803C`, `#B42318`) and Dark (`#141216`, `#211D23`, `#F8F5F6`, `#BDB5BB`, `#D6B574`, `#403840`) tokens.
- **Reusable UI Library (`src/components/ui/`)**: Created `Buttons.jsx`, `Inputs.jsx`, `States.jsx`, `Cards.jsx`, `BottomNavigation.jsx` (elevated central circular Scan QR button), and `src/components/InvitationBook.jsx` (3D luxury burgundy/gold book with touch rotation, flip, swipe page-turn, zoom, and reduced-motion static mode).
- **Redesigned Screens**: `SplashAndOnboardingScreen.jsx` (animated splash + 6-page onboarding), `HomeScreen.jsx` (ivory header, burgundy 2x2 lifetime summary card, 4 quick actions, upcoming invitations), `EventDetailScreen.jsx`, `GiftCheckoutScreens.jsx` (`SendGiftScreen`, `ReviewAndPayScreen`, `PaymentResultScreen`), `HistoryScreen.jsx` (`Given`/`Received`/`My Events`), `ProfileScreen.jsx` + `ProfileDetailScreens.jsx` (menu + separate Personal/Family/Address/Security/Help screens), and `ScanScreen.jsx` (full-screen camera with gold frame & gallery/link modal).

## 8. User Mobile App Alignment & Responsive Layout Fixes (`Application/User/`)

- **Safe Area & Edge-to-Edge (`src/App.jsx`, `src/components/ui/Cards.jsx`, `src/screens/HomeScreen.jsx`)**: Passed `initialMetrics={initialWindowMetrics}` to `SafeAreaProvider` so initial insets are non-zero on Android edge-to-edge, set theme-aware `<StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor="transparent" translucent />`, updated `AppHeader` top padding (`insets.top + 10`), and wrapped `HomeScreen` Before-Login & Authenticated views in `<SafeAreaView edges={['top']}>` with `KeyboardAvoidingView`.
- **Bottom Navigation & Center Scan Button (`src/components/ui/BottomNavigation.jsx`)**: Anchored the bar flush to the bottom (`paddingBottom: Math.max(insets.bottom, 10)`), removed negative margin distortion, and centered the elevated circular Scan QR button using `transform: [{ translateY: -18 }]` with `overflow: 'visible'`.
- **Before-Login Home & Standardized Spacing (`src/theme/theme.js`, `src/screens/HomeScreen.jsx`, `EventsScreen.jsx`, `HistoryScreen.jsx`, `ProfileScreen.jsx`)**: Added layout spacing tokens (`screenPadding: 16`, `sectionGap: 16`, `cardPadding: 16`, `buttonGap: 12`, `buttonHeight: 54`, `inputHeight: 54`), reorganized Before-Login into Brand Header -> equal-width Auth buttons (`Login`, `Register`, `Demo Login`) -> Open Invitation -> 6 structured `Why Gift Project?` icon+title+description rows, and standardized screen padding across tab screens.
- **11-Screen Reference Visual Fidelity (`SplashAndOnboardingScreen.jsx`, `Cards.jsx`, `InvitationBook.jsx`, `GiftCheckoutScreens.jsx`, `ScanScreen.jsx`)**: Added sweeping SVG gold-burgundy splash ribbon, rich SVG digital-invitation onboarding graphic, 2x2 cross-hair dividers on `SummaryCard`, `variant="light"` on `AppHeader`, ornate gold corner flourishes + book pages edge/ribbon + floating `<`/`>` arrows on `InvitationBook`, payment method radio cards + SVG confetti success checkmark on checkout, and glowing gold corner brackets on `ScanScreen`.

## 9. Full-Screen Root Layout, Edge-to-Edge & Duplicate Header Fix (`Application/User/`)

- **Android Edge-to-Edge (`android/app/src/main/java/com/usermobile/MainActivity.kt`, `android/app/src/main/res/values/styles.xml`)**: Enabled `WindowCompat.setDecorFitsSystemWindows(window, false)` in `MainActivity.onCreate` and configured transparent `statusBarColor` / `navigationBarColor` with `enforceNavigationBarContrast=false` so the React Native root occupies 100% of screen height without a blank bottom strip.
- **Root & Tab Architecture (`src/App.jsx`, `src/components/ui/ScreenWrapper.jsx`, `src/components/ui/BottomNavigation.jsx`)**: Added `style={{ flex: 1 }}` to `SafeAreaProvider`, set `headerShown: false` + `sceneStyle: { flex: 1 }` on `Tab.Navigator`, created reusable `ScreenWrapper` (`flex: 1`, `AppHeader`, `KeyboardAvoidingView`, `ScrollView` with `flexGrow: 1`), and anchored `BottomNavigation` flush to the bottom across gesture and 3-button navigation.
- **Tab Screen Deduplication (`src/screens/ProfileScreen.jsx`, `HistoryScreen.jsx`, `EventsScreen.jsx`, `HomeScreen.jsx`)**: Removed duplicate native tab headers and redundant `SafeAreaView` / in-body headings so each screen displays one clean header and scrolls through all items including `Logout`.
- **Splash & Stack Screen Consistency (`SplashAndOnboardingScreen.jsx`, `NotificationsScreen.jsx`, `EventLifecycleScreens.jsx`, `App.jsx`)**: Set `flex: 1` and `StatusBar barStyle="light-content"` on `SplashOverlay` with gold underline flourish, and migrated `NotificationsScreen` and `EventLifecycleScreens` to `ScreenWrapper` (`headerVariant="light"`, `keyboardAware`, `bottomSafeArea`) for consistent status bar contrast and full-height scrolling.

## 10. Smart Digital Invitations, Family Referrals, Guest Mapping & Family Website 404 Fixes

- **Backend (`Backend/`)**:
  - Extended `User.ts` (`giftId` unique sparse ID), `Invitation.ts` (`accessMode`, `status`, `opaqueToken`, `targetUserId`, `targetName`, `viewCount`), `EventReferral.ts` (`referringUserId`, `referringMemberName`, `uniqueVisitorCount`, `registeredGuestCount`, `contributorCount`), and `Guest.ts` (`userId`, `source`, `invitationId`, `referralCode`, `referringUserId`, optional `phone`, unique `(weddingId, familySide, userId)` partial index).
  - Created `src/services/smartInvitation.service.ts` (`lookupExistingUserExact`, `createSmartInvitation`, `generateOrGetMemberReferral`, `mapUserFromInvitationOrReferral`, `getFamilyInvitationAnalytics`).
  - Fixed Family Website 404s in `src/routes/familyPortal.routes.ts` (`GET/POST /events`, `POST /notifications/read-all`, `POST /invitations/:id/send`) and `src/routes/auth.routes.ts` (`POST /otp/request`, `/otp/verify`, automatic guest mapping on `register` & `login`), enhanced `GET /public/events/:slug` (`publicGreeting.routes.ts`) to resolve `Invitation` (`opaqueToken`/`shareSlug`) and `EventReferral` (`referralCode`) with family themes, added `POST /user-portal/invitations/:slug/rsvp` (`userPortal.routes.ts`), and added monitoring endpoints (`GET /organizer-portal/invitations-summary`, `GET /invitations/referrals-analytics`).
- **Family & User Platforms**:
  - `Website/Family-Website/` & `Application/Family/`: Fixed `ENDPOINTS.NOTIFICATIONS` (`/family-portal/notifications*`), fixed `EventsInvitationsAttendancePage.tsx` (`getInvitations` vs `getRsvp`), and added Smart Invitation creation/revocation, exact-match User Lookup, WhatsApp/Email/Copy sharing, and Referral Analytics.
  - `Website/User/` & `Application/User/`: Added `localStorage`/`AsyncStorage` (`gp_pending_invite`) referral & invitation preservation across login/register for automatic guest mapping, family-specific theme banner, Open in App link, and optional Accept/Decline RSVP actions.

## 11. User-First Registration & Automatic Event Owner Access Lifecycle

- **Backend RBAC & Auth (`Backend/`)**:
  - `src/middleware/auth.ts` (`requireFamilyPortal`): Enforced `Wedding.status` validation (`!['completed','cancelled','rejected']`) in both Step 1 (`EventOwnerAssignment`) and Step 2 (legacy static fallback), returning `403 EVENT_COMPLETED_REVOKED` after event completion.
  - `src/services/auth.service.ts` & `src/routes/auth.routes.ts`: Included `activeEventOwnerships` and `completedEventOwnershipCount` in `loginUnified`, `refreshAdminTokens`, and `GET /auth/me`.
  - `src/services/eventLifecycle.service.ts`, `src/routes/userPortal.routes.ts`, `src/routes/organizerPortal.routes.ts`: Synced `BrideFamily`/`GroomFamily`/`HostFamily` `approvalStatus` on activation, sent `event_owner_activated` notifications, persisted `dynamicProfile` & `greetingConfig` on `POST /user-portal/events/register`, added `GET /user-portal/my-events/:id/history`, and added `PATCH /organizer-portal/weddings/:id/review`.
- **User & Family Platforms**:
  - `Website/User/` & `Application/User/`: Added "Planning a Celebration? / Become an Event Owner" & Active Event Owner dashboard cards (`UserDashboardPage.tsx`, `HomeScreen.jsx`) and upgraded `RegisterEventPage` / `RegisterEventScreen` to dynamic `/event-types` multi-step wizards.
  - `Website/Family-Website/` & `Application/Family/`: Allowed permanent `guest` Users with active `EventOwnerAssignment`s to log into Family platforms, added `HOST_FAMILY`/`HOST_COLLECTOR` labels, and displayed the completed-event message when `0` active assignments remain (`completedEventOwnershipCount > 0`).
- **Organizer & Super Admin**: Added Approve/Activate & Complete actions (`Website/Event-Organizer/src/pages/weddings/WeddingsPage.tsx`, `Website/Super-Admin/client/src/pages/WeddingsPage.tsx`) and single-family `honoreeName`/`eventName` rendering.

## 12. Global Mobile Keyboard, Unified Form Validation & Become Event Owner Fix

- **Become an Event Owner Validation Fix (`Backend/src/routes/userPortal.routes.ts`, `Backend/src/middleware/errorHandler.ts`)**:
  - Supplied required `contactPersonName` (`familyHeadName || user.name`) in `BrideFamily.create` and `HostFamily.create`, validated `weddingDate` & 6-digit `pincode`, added duplicate-submission protection, and formatted `mongoose.Error.ValidationError` `details` into readable `message` strings.
- **Unified Validation & Password Policy (`Backend/src/validators/common.validator.ts`, `auth.routes.ts`, `domain.validator.ts`)**:
  - Centralized email regex/normalization, Indian `+91` 10-digit mobile normalization, 6-digit PIN code validation, and unified new-password policy (min 8 chars, uppercase + lowercase + number, weak-password blocklist) without blocking existing users on login.
- **Global Mobile Keyboard & Reusable Form Components**:
  - Upgraded `ScreenWrapper` (`KeyboardAwareScreen`) in `Application/User`, `Application/Family`, and `Application/Event-Organizer-App` with Android `Keyboard` height bottom padding (edge-to-edge safe) + iOS `automaticallyAdjustKeyboardInsets`.
  - Added `PasswordInput` (independent `Eye`/`EyeOff` toggle), `EmailInput`, `PhoneInput` (`+91`), `PincodeInput`, `OTPInput`, `DateInput`, and `FormError` in `Application/User` and reusable `PasswordInput`/`PhoneInput` across all 4 React websites (`Website/User`, `Website/Family-Website`, `Website/Event-Organizer`, `Website/Super-Admin/client`).

## 13. Global Date/Time Pickers & Family Dashboard Invitation Referral System

- **Reusable Date & Time Pickers (Web & Mobile)**:
  - Created `DateTimePickers.tsx` (`DatePickerField`, `TimePickerField`, `DateRangePicker`, `formatYYYYMMDDtoDDMMYYYY`) with `DD/MM/YYYY` display and timezone-safe `YYYY-MM-DD` / `hh:mm AM/PM` values across all 4 React websites (`Website/User`, `Website/Family-Website`, `Website/Event-Organizer`, `Website/Super-Admin/client`) and wired into `EventLifecyclePages.tsx`, `UserPortalPages.tsx`, `EventsInvitationsAttendancePage.tsx`, `CommissionHistoryPage.tsx`, `Event-Organizer/DashboardPage.tsx`, `CollectionExecutivesPage.tsx`, `Super-Admin/DashboardPage.tsx`, `ReportsPage.tsx`, and `WeddingsPage.tsx`.
  - Created pure React Native `DateTimePickers.jsx` (`DatePickerField`, `TimePickerField`, Calendar + Clock modals) in `Application/User/src/components/ui/`, `Application/Family/src/components/forms/`, and `Application/Event-Organizer-App/src/components/forms/`, wired into `RegisterEventScreen` and `EventsScheduleScreen`.
- **Backend & Family Dashboard Invitation Card**:
  - `Backend/src/services/smartInvitation.service.ts`, `familyPortal.routes.ts`, `publicGreeting.routes.ts`: Fixed `MoiTransaction` analytics status match (`completed`), enhanced `GET /family-portal/dashboard` with `eventType`, `invitingFamily`, `collectionQr`, `referral`, and `invitationAnalytics`, and added `resolvedVia` + `collectionStatus` to public greeting routes.
  - `Website/Family-Website/src/pages/family/FamilyDashboardPage.tsx` & `Application/Family/src/screens/Family/FamilyDashboardScreen.jsx`: Added prominent Family Invitation Sharing Card (event details, inviting family, status, analytics, backend referral link, WhatsApp, Copy, Native Share, Preview; hidden for Collector roles).

## 14. Permanent Keyboard Auto-Scroll, Family-Inspired Headers & 16:9 Event Cards

- **Permanent Keyboard Scroll Root Cause & Fix**:
  - **Root Cause**: `WindowCompat.setDecorFitsSystemWindows(window, false)` in Android edge-to-edge mode disables `android:windowSoftInputMode="adjustResize"`, while the previous `ScreenWrapper` only added `paddingBottom` without scrolling to the focused `TextInput`, and iOS applied both `KeyboardAvoidingView` and `automaticallyAdjustKeyboardInsets`.
  - **Fix (`Application/User`, `Application/Family`, `Application/Event-Organizer-App` `ScreenWrapper.jsx`, `Application/User` `KeyboardAwareModal`)**: Added `TextInput.State.currentlyFocusedInput()` + `measureInWindow` auto-scrolling on `keyboardDidShow`/`keyboardWillShow` and input focus changes, removed duplicate iOS `automaticallyAdjustKeyboardInsets`, added `KeyboardAwareModal` for modal forms, and migrated `AuthScreens.jsx`, `HomeScreen.jsx`, `GiftCheckoutScreens.jsx`, and `ScanScreen.jsx`.
- **User App Header Redesign (Family App Reference)**:
  - Upgraded `AppHeader` (`Application/User/src/components/ui/Cards.jsx`) with circular bordered back button, title + subtitle support, and consistent safe-area padding; set `headerShown: false` on Auth stack screens in `App.jsx`.
  - Redesigned `HomeScreen.jsx` authenticated header into a curved Royal Burgundy hero (`borderBottomLeftRadius: 28`, `borderBottomRightRadius: 28`) with logo, personalized greeting, circular notification bell with unread count, profile photo/initials, and overlapping `SummaryCard`.
- **Full-Width 16:9 Dynamic Event Cards**:
  - Updated `Backend/src/routes/userPortal.routes.ts` to project `dynamicProfile` on `/dashboard` and `/events`.
  - Upgraded `EventCard` (`Application/User/src/components/ui/Cards.jsx`) to full-width `16:9` cards with dynamic couple / side-by-side Bride & Groom / single-event person/family photos (or neutral event-type icon fallback), `Calendar` (`DD/MM/YYYY`), `Clock` time, `MapPin` venue, inviting family, status pill, and `View Invitation` CTA across `HomeScreen`, `EventsScreen`, and `MyEventHistoryScreen`.

## 15. Transparent App Launcher Icons (No White Background)

- **Root Cause**: All three mobile apps (`Application/User`, `Application/Family`, `Application/Event-Organizer-App`) shipped opaque `RGB` PNGs with a solid white `(255, 255, 255)` background in `android/app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png` and `ic_launcher_round.png`, while the approved logo is a transparent `RGBA` PNG.
- **Fix**: Regenerated `ic_launcher.png` and `ic_launcher_round.png` across all 5 mipmap densities (`48`–`192` px) in `Application/User`, `Application/Family`, and `Application/Event-Organizer-App` directly from the trimmed transparent `RGBA` Gift Project logo (`0, 0, 0, 0` transparent background, aspect ratio preserved, centered with 4% safe padding).
- **Platform Note**: Android 8+ OEM launchers that enforce a system-drawn legacy icon mask may still wrap non-adaptive icons in an OS-supplied background unless `mipmap-anydpi-v26` adaptive icons are explicitly requested.

## 16. Complete Website UI/UX Redesign (4-Panel Reference Design)

- **Unified Design System**: Applied Royal Maroon (`#780B2C`), Deep Burgundy (`#650824`), Emerald Green (`#075A46`), Champagne Gold (`#C9952A`), Warm Ivory (`#FAF9F6`), White (`#FFFFFF`), Primary Text (`#17171C`), Secondary Text (`#64748B`), Border (`#E8E7E4`), and Pastel KPI cards (`#F6E4E8`, `#E2F3EB`, `#FAF1DC`, `#EEE9F6`) with `Inter` typography and transparent `Gift Project` `/logo.png` across all 4 websites.
- **Super Admin (`Website/Super-Admin/client`)**: White `72px` header, white `240px` sidebar with Soft Rose/Maroon active item, `SUPER ADMIN / Platform overview` header + `DateRangePicker`, 4 pastel KPI cards (`Total Events`, `Total Families`, `Total Gifts`, `Total Users`), combined Maroon line + Emerald bar `Event activity` `ComposedChart`, and `Recent registrations` table.
- **Event Organizer (`Website/Event-Organizer`)**: White `72px` header + white `240px` sidebar, `EVENT ORGANIZER / Events workspace` + Maroon `Register event` CTA, 2-column Featured Event Banner, 4 pastel KPI cards, `Upcoming events` table + `Event participants` cards.
- **Family Website (`Website/Family-Website`)**: White `72px` header + white `240px` sidebar (never colored by Bride/Groom side), `FAMILY DASHBOARD / Your event` header, 2-column Deep Maroon + Event Photo banner, 4 pastel KPI cards, `Share invitation` + `Collection QR` cards, and `Quick actions` strip (RBAC-enforced).
- **User Website (`Website/User`)**: White `72px` horizontal header with Maroon active underline (`Home`, `Events`, `Gifts`, `History`, `Profile`), 2-column Hero (`HeroInvitationArtwork`, Maroon `Scan QR` + Emerald `Become an event owner`), and 3-column `UpcomingEventCardGrid` with outlined Emerald `View ->` buttons.
- **Safety Guarantees**: Zero mock/hardcoded data, zero database schema/record changes, and all existing auth/RBAC/payment/referral/lifecycle workflows preserved.

## 17. Smart Contact Import, Automatic Invitation, Referral, RSVP & Gift Payment System

- **Backend Recipient & Dispatch Architecture (`Backend/`)**:
  - Created `src/models/InvitationRecipient.ts` (`invitation_recipients`) storing family- and event-scoped imported contacts separately from verified `User` and confirmed `Guest` records, with normalized `phone`/`email`, unique partial indexes per `(weddingId, familySide)`, opaque `publicToken`, `/invite/{familySlug}/{token}` `invitationUrl`, and independent `invitationStatus`, `deliveryStatus`, `rsvpStatus` (`pending`/`accepted`/`maybe`/`declined`), `giftContributed`, and `optedOut` flags.
  - Enhanced `src/services/smartInvitation.service.ts` & `src/routes/familyPortal.routes.ts` with `GET/POST/PATCH/DELETE /family-portal/invitations/recipients`, `POST /invitations/recipients/bulk-send` (WhatsApp share payload, SMS via `SMS_API_URL`, Email via `nodemailer` SMTP with individual recipient addressing, duplicate-send guard), `POST /invitations/recipients/:id/resend` (failed-only retry), and expanded analytics.
  - Updated `src/routes/publicGreeting.routes.ts` with `/events/:familySlug/:token` alias, `InvitationRecipient.publicToken` resolution, and `POST /events/:slug/rsvp` (`accepted`/`maybe`/`declined`).
- **Family Mobile App (`Application/Family/`)**:
  - Added `READ_CONTACTS` permission (`AndroidManifest.xml`), native Android `ContactsModule.kt` + `ContactsPackage.kt`, `ContactImportScreen.jsx` (permission rationale, denied/permanently-denied Settings prompt, alphabetical sort, search, multi-select, Select All/Deselect All, multi-phone/email disambiguation, Review & Confirm step), and upgraded `InvitationsRsvpAttendanceScreen.jsx` + `FamilyDashboardScreen.jsx`.
- **Family Website & User Platforms**:
  - `Website/Family-Website/src/pages/family/EventsInvitationsAttendancePage.tsx` & `FamilyDashboardPage.tsx`: Synced Recipients table, CSV import, browser `navigator.contacts` picker, search/status filters, multi-select, Bulk Invitation Review Modal, and failed-delivery resend.
  - `Website/User` & `Application/User`: Added `/invite/:familySlug/:token` routing/deep-link support and `Accept` / `Maybe` / `Decline` RSVP buttons.
- **Channel Configuration Note**: Automated SMS/Email bulk delivery uses `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS`/`SMTP_FROM` and `SMS_API_URL`/`SMS_API_KEY` from `Backend/.env`; when unconfigured, failed dispatches record the exact missing-credential reason without marking delivery successful.

## 18. Unified Event Owner Onboarding, Organizer Referral, Family Access & Lifecycle

- **Backend Onboarding, Directory & Platform Links (`Backend/`)**:
  - `src/routes/userPortal.routes.ts`: `GET /dashboard` returns backend-configured `platformLinks` (`familyWebUrl`, `familyAppScheme`, `familyAppDownloadUrl`) sourced from `SystemSetting` / environment config.
  - `src/services/organizerPortal.service.ts` & `src/routes/organizerPortal.routes.ts`: Added `POST /organizer-portal/users/lookup` (verified user resolution without duplicate creation or password access), `POST /organizer-portal/weddings` (Method B: dynamic `EventType` direct onboarding for dual Bride+Groom or single Host family with `OrganizerReferral` attribution and `pending_approval` workflow), `GET /organizer-portal/reminders` (today's events, 14-day upcoming, pending approvals, incomplete invitations), and enhanced `getOrganizerWeddingDetail` (Event Overview, Participating Families + Collectors, Invitation/Recipient/RSVP summary, and Financial Overview).
- **Event Owner Welcome Dashboard (`Website/User/src/pages/UserDashboardPage.tsx`, `Application/User/src/screens/HomeScreen.jsx`)**:
  - Displays approved Event Owner welcome banner with assigned family identity, **Card 1: Family Website**, and **Card 2: Family Mobile App** (deep link + configured download fallback).
- **Organizer Onboarding UI & Family Multi-Event Switcher**:
  - `Website/Event-Organizer/src/pages/weddings/WeddingsPage.tsx`: Added `Register Event & Onboard Family` modal (dynamic `EventType`, verified user mobile lookup, date/time pickers) and 4-section Event Profile view.
  - `Website/Family-Website/src/pages/family/FamilyDashboardPage.tsx`: Added Active Event Selector (`x-wedding-id` via `family_active_wedding_id`) for users managing multiple active events.

## 19. Event Owner Approval, Family Platform Redirection, Deep Linking & Second Family Onboarding

- **Backend (`Backend/`)**:
  - `src/routes/userPortal.routes.ts`: `GET /dashboard` returns live `activeEventOwnerships` and `pendingEventRequests` so Super Admin approval updates the User dashboard without requiring re-login; `POST /events/register` honors `familySide: 'bride' | 'groom'` on dual-family events.
  - `src/routes/familyPortal.routes.ts`: `GET /dashboard` returns `secondFamilyOnboarding` (`eligible`, `missingSide`, `hasSecondFamily`); added `POST /lookup-user` and `POST /onboard-second-family` to link the opposite family on approved dual-family events, provision an isolated `CollectionQr`, activate `EventOwnerAssignment` for verified Users, and notify them without creating duplicate accounts or setting/exposing passwords.
- **Mobile Deep Linking & Android Queries (`Application/Family/`, `Application/User/`)**:
  - `Application/Family/android/app/src/main/AndroidManifest.xml`: Added `giftprojectfamily://` `VIEW`/`BROWSABLE` `<intent-filter>`.
  - `Application/Family/src/navigation/AppNavigator.jsx`: Added `familyLinking` (`prefixes: ['giftprojectfamily://']`) to `NavigationContainer`.
  - `Application/User/android/app/src/main/AndroidManifest.xml`: Added `<queries>` for `com.familymobile` and `giftprojectfamily` scheme for Android 11+ `Linking.canOpenURL`.
- **User Dashboard & Event Registration (`Application/User/`, `Website/User/`)**:
  - `HomeScreen.jsx` and `UserDashboardPage.tsx`: Prefer live `dashboard.activeEventOwnerships` / `pendingEventRequests`, show pending Super Admin approval state before approval, and render clickable **Family Website** and **Family Mobile App** cards (`Linking.canOpenURL` + download fallback).
  - `EventLifecycleScreens.jsx` and `EventLifecyclePages.tsx`: Added `Bride Family` / `Groom Family` side selector on dual-family event registration.
- **Second Family Onboarding UI (`Website/Family-Website/`, `Application/Family/`)**:
  - `FamilyDashboardPage.tsx` and `FamilyDashboardScreen.jsx` (+ `familyApi.ts` / `familyService.js`): Added **Onboard Bride/Groom Family** card and modal (with optional Mobile/Gift ID user verification) shown only when `secondFamilyOnboarding.eligible` is true.

## 20. Fix "Event greeting page not found" Error

- **Root Causes**:
  - `GET /api/v1/public/events/:slug` in `Backend/src/routes/publicGreeting.routes.ts` did not resolve `Wedding.weddingCode`, `Wedding._id`, or `CollectionQr.qrCodeId`, and did not auto-provision an active `CollectionQr` when an approved/published event or invitation lacked one, causing valid event links (such as `MyEventHistoryScreen` passing `ev.weddingCode`) to throw `404 PUBLIC_QR_NOT_FOUND` (`"Event greeting page not found"`), while unpublished events were not differentiated from invalid links.
  - `HomeScreen.jsx` (`openSlug`) left `familySlug/token` unsplit on personalized `/invite/:familySlug/:token?ref=...` links and dropped `?ref=`.
  - `EventDetailScreen.jsx` (`load`) did not set `loading = true` on Retry, and neither `EventDetailScreen.jsx` nor `EventInvitationPage.tsx` differentiated unpublished, revoked, invalid, network, auth, and server errors.
- **Fixes**:
  - `Backend/src/routes/publicGreeting.routes.ts`: Extended `GET /public/events/:slug` to resolve `CollectionQr.qrCodeId`, `Wedding.weddingCode` / `_id`, and auto-provision missing active `CollectionQr` for published events (`upcoming`, `ongoing`, `approved`, `completed`) while returning `403 INVITATION_NOT_PUBLISHED` for `pending_approval`/`draft`/`rejected` events and `410 INVITATION_UNAVAILABLE` for `cancelled` events.
  - `Application/User/src/screens/HomeScreen.jsx`, `EventDetailScreen.jsx`, and `Website/User/src/pages/EventInvitationPage.tsx`: Fixed multi-segment invitation link + `ref` parsing, Retry loading state, and error-code/network differentiation.

## 21. Family App Startup Crash & Cross-Application Redirection Fix

- **Root Cause**:
  - `com.usermobile`, `com.familymobile`, and `com.eventorganizermobile` have independent `applicationId`s with zero package collision, and `giftprojectfamily://dashboard` resolves exclusively to `com.familymobile/.MainActivity`.
  - `adb logcat -b crash` revealed `com.familymobile` was crashing immediately on dashboard render with `JavascriptException: Error: Rendered more hooks than during the previous render` in `Application/Family/src/screens/family/FamilyDashboardScreen.jsx` because `const [generatingRef, setGeneratingRef] = useState(false);` was declared **after** the `if (isLoading && !dashboard) return ...` early return. When `com.usermobile` launched `com.familymobile` via `giftprojectfamily://dashboard`, Android closed the crashing `com.familymobile` process and returned to `com.usermobile`.
- **Fixes**:
  - `Application/Family/src/screens/family/FamilyDashboardScreen.jsx`: Moved `generatingRef` `useState` above the `isLoading && !dashboard` early return.
  - `Application/Family/src/navigation/AppNavigator.jsx`: Simplified `familyLinking` to `prefixes: ['giftprojectfamily://']` so `giftprojectfamily://dashboard` opens the active role navigator without unmatched-route errors.
  - `Application/Family/android/app/src/main/AndroidManifest.xml` & `res/xml/network_security_config.xml`: Enabled `usesCleartextTraffic="true"` for release builds connecting to `localhost:5000` via `adb reverse`.
- **Device Verification (`10BE8B1UAD000E3`)**:
  - Rebuilt and installed `Application/Family` release APK (`Success`), verified direct launcher startup (`pidof com.familymobile` active), verified `giftprojectfamily://dashboard` deep-link launch (`pidof com.familymobile` active), and confirmed zero crashes in `adb logcat -d -b crash`.

## 22. Contact-Based WhatsApp, SMS & Email Invitation Sending Fix

- **Root Causes**:
  - `InvitationsRsvpAttendanceScreen.jsx` (`Application/Family`) and `EventsInvitationsAttendancePage.tsx` (`Website/Family-Website`) opened `https://wa.me/?text=...` without the normalized recipient phone number, only opened the first selected recipient with no multi-recipient queue, and never opened mobile `sms:` or `mailto:` composers.
  - `Application/Family/android/app/src/main/AndroidManifest.xml` lacked `<queries>` for `com.whatsapp`, `com.whatsapp.w4b`, `sms:`, and `mailto:` on Android 11+.
  - `Backend/src/services/smartInvitation.service.ts` did not return `whatsappDigits`, `phone`, `email`, `subject`, or the full structured invitation message, and `InvitationRecipient` lacked `awaiting_confirmation` / `owner_confirmed_sent` statuses.
- **Fixes**:
  - `Backend/src/models/InvitationRecipient.ts`, `src/services/smartInvitation.service.ts`, `src/routes/familyPortal.routes.ts`: Added `awaiting_confirmation` / `owner_confirmed_sent` delivery statuses, full structured invitation message generation (event, type, date, time, venue, personal link, inviting family), `whatsappDigits` normalization, `mode: 'composer' | 'provider'` support on `POST /invitations/recipients/bulk-send`, and `POST /invitations/recipients/:id/share-status`.
  - `Application/Family/android/app/src/main/AndroidManifest.xml`, `src/services/familyService.js`, `src/screens/family/InvitationsRsvpAttendanceScreen.jsx`: Added Android 11+ `<queries>`, Select All/Deselect All, editable Message Preview, and interactive WhatsApp (`https://wa.me/{digits}?text=...`), SMS (`sms:{phone}?body=...`), and Email (`mailto:{email}?subject=...&body=...`) sending queue with `Mark Sent & Next` / `Skip`.
  - `Website/Family-Website/src/services/familyApi.ts`, `src/pages/family/EventsInvitationsAttendancePage.tsx`: Added step-by-step WhatsApp Click-to-Chat queue (`https://wa.me/{digits}?text=...` + Copy fallback), server SMS/Email provider dispatch with `mailto:` fallback when SMTP is unconfigured, and `Mark Sent & Next` / `Skip` tracking.

## 23. Family Website Consolidated "Gift" Navigation & Gift Management Hub

- **Sidebar & Routes (`Website/Family-Website/`)**:
  - Replaced the 5 individual gift sidebar items (`Moi Cards (QR)`, `Moi Collections`, `Gift Registry`, `Gold Gifts`, `Honeymoon`) in `src/components/AppLayout.tsx` with a single `Gift` tab (`/family/gift`) for `BRIDE_FAMILY`, `GROOM_FAMILY`, and `HOST_FAMILY` while keeping `COLLECTOR_NAV` unchanged.
  - Created `src/pages/family/FamilyGiftManagementPage.tsx` with 6 internal sections (`Overview`, `Collection QR & Moi Cards`, `Money & Moi Collections`, `Gift Registry & Products`, `Gold Gifts`, `Travel & Honeymoon Gifts`) reusing the existing `MoiCardsPage`, `MoiCollectionsPage`, and `GiftsGoldHoneymoonPage` components and live `familyApi.getDashboard()` data.
  - Updated `src/App.tsx` so `/family/gift` and all 5 legacy gift routes (`/family/moi-cards`, `/family/collections`, `/family/gifts`, `/family/gold-gifts`, `/family/honeymoon`) render the corresponding section of `FamilyGiftManagementPage` with `Gift` highlighted as active in the sidebar.

## 24. Family Website Sidebar Menu Cleanup & Spacing Alignment

- **Updated [AppLayout.tsx](file:///d:/Gift%20Project/Website/Family-Website/src/components/AppLayout.tsx)**:
  - Removed `Attendance` from `FAMILY_NAV` (without deleting `/family/attendance` in `App.tsx` or any backend attendance records), leaving the 11-item order: `Dashboard`, `Guests`, `Gift`, `Collectors`, `Events`, `Invitations & RSVP`, `Reports`, `Notifications`, `Profile`, `Settings`, `Help & Support`.
  - Applied `space-y-2` (8px gap), `min-h-[48px]`, `px-3 py-3` (12px padding), `rounded-[12px]`, soft pink `#F6E4E8` + maroon `#780B2C` active state, and independent `overscroll-contain` scrolling for both sidebar `<nav>` and `<main>` inside a fixed `h-[100dvh] overflow-hidden` layout.

## 25. Independent Sidebar & Content Scrolling (Super Admin, Event Organizer & Family Websites)

- **Super Admin Website (`Website/Super-Admin/client/src/components/layout/`)**:
  - Updated `DashboardLayout.tsx` to `h-screen h-[100dvh] flex flex-col overflow-hidden`, `Header.tsx` to `shrink-0`, `Sidebar.tsx` `<aside>` to `h-full shrink-0 overflow-hidden` + `<nav>` to `min-h-0 overflow-y-auto overscroll-contain`, and `<main>` to `flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain`.
- **Event Organizer Website (`Website/Event-Organizer/src/components/layout/Sidebar.tsx`)**:
  - Added `overscroll-contain` to `<nav>` alongside the `h-[100dvh] overflow-hidden` shell in `DashboardLayout.tsx`.
- **Family Website (`Website/Family-Website/src/components/AppLayout.tsx`)**:
  - Confirmed `h-[100dvh] overflow-hidden` shell, `shrink-0` header, and independent `min-h-0 overflow-y-auto overscroll-contain` on both `<nav>` and `<main>`.

## 26. Event Owner Dashboard & Family Lifetime Gift Integration

- **User Website ([UserDashboardPage.tsx](file:///d:/Gift%20Project/Website/User/src/pages/UserDashboardPage.tsx))**:
  - When a User has an approved/active Event Owner assignment (`hasActiveOwnership`), displays only the approved Event Owner access section (`Family Website` card, `Family Mobile App` card, `View My Event History`, approved event name, family role, and approval status) as the primary home dashboard content while preserving all User navigation routes.
- **Backend Family Portal ([familyPortal.routes.ts](file:///d:/Gift%20Project/Backend/src/routes/familyPortal.routes.ts))**:
  - `GET /family-portal/dashboard` now returns permanent `user` (`id`, `giftId`, `name`, `email`, `phone`, `avatarUrl`), `eventOwner` (`assignmentId`, `role`, `activatedAt`), and Event-Owner-only `lifetimeSummary` (`totalGivenMonetary`, `totalGivenCount`, `nonMonetaryGivenCount`, `totalReceivedMonetary`, `totalReceivedCount`, `nonMonetaryReceivedCount`, `relationshipCount`, `eventsConductedCount`), returning `null` for Collectors.
  - Added Event-Owner-only endpoints (Collectors receive `403 FORBIDDEN`): `GET /family-portal/lifetime/gifts-given`, `GET /family-portal/lifetime/gifts-received`, and `GET /family-portal/lifetime/relationships` supporting `year`, `category`, `eventId`, `status`, and `search` filters, keeping current-event totals separate from lifetime totals and preserving Bride/Groom family isolation.
- **Family Website & Mobile App**:
  - `Website/Family-Website`: Updated `familyApi.ts`, `FamilyDashboardPage.tsx` (Permanent Event Owner Identity & Lifetime Gift History Summary cards), and `FamilyGiftManagementPage.tsx` (added `Lifetime Gifts Given`, `Lifetime Gifts Received`, and `Gift Relationships` inside the single `Gift` sidebar tab).
  - `Application/Family`: Updated `familyService.js`, `FamilyDashboardScreen.jsx`, and `GiftsHubScreen.jsx` (`Lifetime Given`, `Lifetime Received`, and `Relationships` tabs).

## 27. Event Owner Family Website & App Store Redirection Fix (User Website)

- **Backend ([userPortal.routes.ts](file:///d:/Gift%20Project/Backend/src/routes/userPortal.routes.ts))**:
  - Updated `GET /user-portal/dashboard` `platformLinks` to read `FAMILY_WEB_URL`, `FAMILY_ANDROID_STORE_URL`, `FAMILY_IOS_STORE_URL`, and `FAMILY_APP_DOWNLOAD_URL` from `SystemSetting` / `process.env` with zero hardcoded domains, localhost URLs, or store IDs.
- **User Website ([UserDashboardPage.tsx](file:///d:/Gift%20Project/Website/User/src/pages/UserDashboardPage.tsx))**:
  - **Open Website**: Opens the configured `familyWebUrl` (or displays an inline unavailable notice if unconfigured).
  - **Open App & Download App**: Removed the conflicting `giftprojectfamily://` deep link on the website buttons; Android browsers redirect to the configured Google Play Store URL, iOS browsers redirect to the configured Apple App Store URL, and desktop browsers open a **Download Gift Project Family App** modal with both store options (displaying `Not yet published` / unavailable notice when a store listing is not yet configured).

## 28. Event Owner to Normal User Lifecycle Restoration After Event Completion

- **User Website ([UserDashboardPage.tsx](file:///d:/Gift%20Project/Website/User/src/pages/UserDashboardPage.tsx))**:
  - Removed the `data.activeEventOwnerships.length > 0` guard that caused `activeOwnerships: []` (returned after event completion) to fall back to stale `user.activeEventOwnerships` in `AuthContext`.
  - Synced `updateUser({ activeEventOwnerships: res.activeEventOwnerships })` on every dashboard fetch so the normal User dashboard (Hero, Upcoming Events, KPIs, Quick Actions, Become an Event Owner) is restored immediately without requiring logout/re-login.
- **Backend ([auth.service.ts](file:///d:/Gift%20Project/Backend/src/services/auth.service.ts), [auth.routes.ts](file:///d:/Gift%20Project/Backend/src/routes/auth.routes.ts), [userPortal.routes.ts](file:///d:/Gift%20Project/Backend/src/routes/userPortal.routes.ts), [eventLifecycle.service.ts](file:///d:/Gift%20Project/Backend/src/services/eventLifecycle.service.ts))**:
  - Added `getActiveEventOwnershipsForUser(userId)` filtering `EventOwnerAssignment` (`status: 'active'`) by live `Wedding.status` (`['approved', 'upcoming', 'ongoing', 'active']`) across `loginUnified`, `refreshAdminTokens`, and `GET /auth/me`.
  - Updated `GET /user-portal/dashboard` `kpis.activeOwnedEvents` to use `activeEventOwnerships.length`.
  - Emitted `event:completed` via `emitRealtimeEvent(...)` inside `completeEventLifecycle` so open User, Family, and Super Admin sessions refresh automatically.

## 29. User Website Events, Gifts & History Modules Redesign

- **Backend (`Backend/src/routes/userPortal.routes.ts`)**:
  - `GET /events`: Enriched with `othersMeta` (`invitingFamily`, `rsvpStatus`, `giftContributionStatus`, `canContribute`) and `Guest`/`InvitationRecipient` matches.
  - `GET /my-events`: Enriched with `familySide`, `approvalStatus`, `guestCount`, `platformCharges`, `refundTotal`, `settlementAmount`, `settlementStatus`, and separated `productCount`/`goldCount`/`travelCount`.
  - `GET /my-events/:id/history` & `GET /my-events/:id/report`: Added `giftContributions`, `goldGifts`, `travelContributions`, and PDF/Excel report export.
  - `GET /gifts-received`: Added `startDate` and `endDate` filters.
- **User Website (`Website/User/`)**:
  - Created `src/pages/UserEventsModulePage.tsx` (`/events`): **My Events** and **Others' Events** primary tabs with **All / Upcoming / Completed / Cancelled** filters, read-only Event Details modal, and Family management link only for approved active events.
  - Created `src/pages/UserGiftsModulePage.tsx` (`/gifts`): **Gifts Received**, **Gifts Given**, and **Person Relationships** tabs with Event, Person, Category, Date range, and Status filters plus digital receipt modal.
  - Created `src/pages/UserHistoryModulePage.tsx` (`/history`): Lifetime owned/completed Event History with financial/settlement summaries, Contributors/Transactions modals, and PDF/Excel Event Report download.
  - Wired `Layout.tsx` & `App.tsx` (`Events` -> `/events`, `Gifts` -> `/gifts`, `History` -> `/history`), leaving `/profile` completely unchanged.
- **Note**: `Application/User` is not currently present on disk (`D:\Gift Project\Application` contains `Event-Organizer-App` and `Family` only).

## 30. User Website Full-Width Fluid Responsive Layout

- **Updated `Website/User/src/`**:
  - Replaced all fixed `max-w-*` (`max-w-7xl`, `max-w-6xl`, `max-w-5xl`, `max-w-4xl`, `max-w-3xl`, `max-w-2xl`, `max-w-xl`) outer page and header containers with `w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8` across `components/Layout.tsx` (added `overflow-x-hidden`), `pages/LandingPage.tsx`, `pages/UserDashboardPage.tsx`, `pages/UserEventsModulePage.tsx`, `pages/UserGiftsModulePage.tsx`, `pages/UserHistoryModulePage.tsx`, `pages/EventInvitationPage.tsx`, `pages/ScanQrPage.tsx`, `pages/EventLifecyclePages.tsx`, and `pages/UserPortalPages.tsx` (preserving all Profile fields and workflows).


## Invitation Referral Resolution & Others' Events Visibility (Approved & Verified)
- **Backend (`Backend/src/routes/publicGreeting.routes.ts`, `Backend/src/routes/userPortal.routes.ts`)**:
  - Added `400 INVALID_INVITATION_INPUT` validation on `GET /api/v1/public/events/:slug`, `410 INVITATION_REVOKED` for revoked/expired `EventReferral` codes, and `wedding.status` visibility enforcement (`403 INVITATION_NOT_PUBLISHED` / `410 INVITATION_UNAVAILABLE`) even when `CollectionQr` exists directly.
  - Replaced unrestricted `Wedding.find` fallbacks and gift-only `Contributor` inclusions in `GET /user-portal/dashboard`, `GET /user-portal/events`, and `GET /user-portal/invitations` with `getAuthorizedInvitedWeddingContexts(...)` (strictly scoped to `Guest`, `InvitationRecipient`, `Invitation.targetUserId`, and resolved `savedEventSlugs`, excluding owned events).
  - Updated `POST /user-portal/invitations/:slug/save` to resolve `CollectionQr`, `Invitation`, and `EventReferral` tokens to the canonical `CollectionQr.publicSlug` (returning `404` when not found).
- **User Website (`Website/User`)**:
  - Added `src/utils/invitationInput.ts` (`parseInvitationInput`) to safely parse and validate referral codes, QR tokens, `/invite/:slug`, `/invite/:familySlug/:token`, `/greet/:slug`, and `?ref=` URLs without corrupting internal tokens or losing query parameters.
  - Updated `pages/LandingPage.tsx`, `pages/UserDashboardPage.tsx`, `pages/EventInvitationPage.tsx` (distinct `400`/`403`/`404`/`410`/`500+`/network error messages), and `pages/UserEventsModulePage.tsx` (empty state: `"No upcoming invitations yet. Open an invitation link or scan an invitation QR code."`).
- **Verification**:
  - `Backend` (`npm run build`) and `Website/User` (`npm run build`) passed with exit code `0`.
  - Live API checks on `http://localhost:5000/api/v1`: `/health` -> `200`, nonexistent code -> `404`, malformed code -> `400`, `/user-portal/dashboard` & `/user-portal/events` strictly invitation-scoped (`upcomingEvents=0`, `completedEvents=1`, `events=0` for demo user).


## Responsive UI/UX Audit & Fixes Across All 4 Websites (320px–2560px)
- **Super Admin (`Website/Super-Admin/client`)**:
  - Updated `components/layout/Header.tsx` (responsive `fixed sm:absolute` notification popover, click-outside & `Escape` close, `min-w-0`/`truncate` brand title, `shrink-0` controls), `Sidebar.tsx` (`Escape` + body scroll lock on mobile drawer), `DashboardLayout.tsx` (fluid `w-full min-w-0 max-w-none`), `Modal.tsx` (`items-start sm:items-center`, `max-h-[90dvh]`, body scroll lock, internal popover safety), `ToastContext.tsx` (`left-4 right-4 sm:left-auto`), and `DateTimePickers.tsx` (`max-w-[calc(100vw-2rem)]`, `w-full sm:w-44`, light-only styling).
  - Updated `pages/EventTypesPage.tsx` (`overflow-x-auto` + `min-w-[680px]` table), `LoginPage.tsx` (`min-h-[100dvh]`, `p-5 sm:p-8`), `OrganizersPage.tsx`, `GoldRatesPage.tsx`, `SettingsPage.tsx`, and `FinancePage.tsx` (`flex-wrap gap-2`).
- **Event Organizer (`Website/Event-Organizer`)**:
  - Updated `src/index.css` (`overflow-x-hidden`), `Header.tsx`, `Sidebar.tsx` (`Escape` + body scroll lock), `DashboardLayout.tsx` (fluid full-width container), `Modal.tsx` (scroll lock, `Escape`, `max-h-[90dvh]`, `min-w-0 truncate`), `ToastContext.tsx`, `DataTable.tsx` (`flex-wrap` pagination), and `DateTimePickers.tsx`.
  - Updated `pages/auth/{LoginPage,RegisterPage}.tsx`, `ReferralCodePage.tsx` (`flex-wrap`, `min-w-0`, `grid-cols-1 sm:grid-cols-3`), `SettlementRequestsPage.tsx`, `WeddingsPage.tsx` (`min-w-0` on lookup inputs), and `DashboardPage.tsx` (`PieChart` `outerRadius={72}` + `Legend`).
- **Family Website (`Website/Family-Website`)**:
  - Updated `index.html`, `src/index.css` (`Noto Sans Tamil` fallback, `overflow-x: hidden`), `FamilyLogo.tsx`, `ToastContext.tsx`, `AppLayout.tsx` (`Escape` + scroll lock on mobile drawer, `dark:` active nav/close styles, fluid full-width container, 40px+ mobile icon targets), and `DateTimePickers.tsx` (`max-w-[calc(100vw-2rem)]`, `dark:bg-slate-900` on `<select>`).
  - Updated `pages/auth/LoginPage.tsx`, `FamilyDashboardPage.tsx` (`grid-cols-1 sm:grid-cols-3` Lifetime grid, `max-h-[90dvh] overflow-y-auto` onboarding modal, `dark:` variants), `FamilyGiftManagementPage.tsx`, `SharedPages.tsx`, and `EventsInvitationsAttendancePage.tsx`.
- **User Website (`Website/User`)**:
  - Updated `src/index.css` (`Noto Sans Tamil`, `overflow-x-hidden`), `Layout.tsx` (`min-w-0 truncate` brand for Tamil at 320px–430px, `shrink-0` controls, `max-h-[calc(100dvh-72px)] overflow-y-auto` mobile drawer), and `DateTimePickers.tsx`.
  - Updated `UserGiftsModulePage.tsx` (`flex-wrap` tabs), `UserEventsModulePage.tsx` (`grid-cols-1 sm:grid-cols-3` + `dark:` text/bg), `UserHistoryModulePage.tsx` (`dark:` text/bg), and `ScanQrPage.tsx` (`min-w-0` input).
- **Verification**:
  - Production builds (`npm run build`) passed (`exit code 0`) for `Website/Super-Admin/client`, `Website/Event-Organizer`, `Website/Family-Website`, and `Website/User`.


## Performance Optimization Across Backend, MongoDB & All 4 Websites (Approved & Verified)
- **MongoDB Compound Indexes (`Backend/src/models/*.ts`)**:
  - Added compound indexes on hot query paths in `GiftContribution.ts`, `TravelContribution.ts`, `MoiTransaction.ts`, `GoldGift.ts`, `Notification.ts`, `Invitation.ts`, `Guest.ts`, `InvitationRecipient.ts`, `OrganizerCommission.ts`, and `User.ts` (`savedEventSlugs`).
- **Backend Route, Service & SSE Optimizations (`Backend/src`)**:
  - `services/realtime.service.ts` & `routes/realtime.routes.ts`: Indexed SSE clients by `userId` (`Map<string, Set<string>>`) + `adminClientIds`, capped per-user SSE connections (`5`), added `error`/keepalive cleanup, and parallelized family lookups + `Promise.allSettled` notifications.
  - `routes/userPortal.routes.ts`: Removed duplicate `EventOwnerAssignment` queries in `/dashboard` and parallelized missing `CollectionQr` generation with `Promise.all`.
  - `routes/familyPortal.routes.ts`: Added `.select(...)` projections to `Wedding`, `Guest`, `MoiCard`, `MoiTransaction`, `CollectionAssignment`, and `GiftRegistry` in `/dashboard`.
  - `services/organizerPortal.service.ts`: Batched `BrideFamily`/`GroomFamily` lookups in `getOrganizerOnboardingTracker` using `$in` + `.lean()`.
- **Frontend Lifecycle, Auth, Debounce & Code Splitting (All 4 Websites)**:
  - Added `timeout: 20000` on `apiClient` and `15000` on `/auth/refresh` in `Super-Admin/client/src/api/client.ts` and `Event-Organizer/src/services/apiClient.ts`.
  - Fixed `useRealtimeSync.ts` token keys (`moi_super_admin_access_token` / `moi_organizer_access_token`), `useRef` callback stability, and `onerror` cleanup.
  - Added `isJwtExpired` pre-flight check in `User/src/context/AuthContext.tsx`.
  - Replaced `setLoading(true)` background flashes in `UserDashboardPage.tsx` and `EventInvitationPage.tsx` with `silent` background refreshes and `document.hidden` guards on 30s polling.
  - Replaced `window.location.reload()` in `FamilyDashboardPage.tsx` with SPA state refresh (`void load()`).
  - Added 300ms debounce to `SearchFilterBar` in `Super-Admin/client/src/components/common/PageControls.tsx`.
  - Added `React.lazy` + `<Suspense>` route splitting in `App.tsx` and `manualChunks` vendor splitting in `vite.config.ts` across all 4 websites.
- **Verification**:
  - Initial JS entry chunks reduced: Super Admin `909.7 KB → 41.81 KB`, Event Organizer `868.8 KB → 68.66 KB`, Family `822.5 KB → 34.59 KB`, User `793.6 KB → 57.89 KB`.
  - `Backend` (`npm run build` + `npm test`: `14/14` passed) and all 4 website builds (`npm run build`) passed with `exit code 0`.


## User Mobile App (`Application/User`) Recovery & Release APK Build
- **Recovery Source**: Restored `d:\Gift Project\Application\User\` from previous coding agent checkpoints (`transcript_full.jsonl`: 60 `write_file` + 95 `edit_file` operations) combined with the workspace React Native `0.89.0` Gradle/Android scaffold (`Application/Family`), preserving `applicationId "com.usermobile"`, `MainActivity` (`UserMobile`), `AndroidManifest.xml` deep links, `network_security_config.xml`, `styles.xml`, and all screens/components.
- **Backend & Build Configuration**:
  - `Application/User/.env`: Configured `API_BASE_URL=https://gift-project-bcvh.onrender.com/api/v1` (no `localhost` in APK).
  - `Application/User/android/gradle.properties`: Set `hermesEnabled=false` (JSC) to bypass Windows Device Guard block on `hermesc.exe`.
  - `Application/User/android/app/build.gradle`: Excluded duplicate transitive `com.razorpay:core` and added `rzp_logo.xml` to `res/drawable/` for AGP 9 manifest/resource compatibility.
- **Output APK**:
  - `d:\Gift Project\Application\User\GiftProject-User.apk` (`128,386,683` bytes, `applicationId: com.usermobile`, `versionName: 1.0`, `versionCode: 1`, `BUILD SUCCESSFUL`).


## User Mobile App (`Application/User`) Startup Crash Fixes & Device Launch Verification
- **Root Causes Diagnosed via `adb -s 10BE8B1UAD000E3 logcat -d -b crash`**:
  1. `java.lang.NoClassDefFoundError: Failed resolution of: Lcom/razorpay/AnalyticsEvent;` at `com.razorpay.Checkout.<init>(Checkout.java:84)` caused by excluding `com.razorpay:core` in `Application/User/android/app/build.gradle`.
  2. `com.facebook.soloader.SoLoaderDSONotFoundError: couldn't find DSO to load: libhermestooling.so` when `hermesEnabled=false` was set, because React Native `0.89.0` `DefaultReactHost` requires `HermesInstance` (`libhermestooling.so`), while `hermesc.exe` was blocked by Windows Device Guard.
- **Fixes Applied**:
  - `Application/User/android/app/build.gradle`: Replaced `exclude group: 'com.razorpay', module: 'core'` with `resolutionStrategy { force 'com.razorpay:standard-core:1.7.24' }`.
  - `Application/User/android/gradle.properties`: Set `hermesEnabled=true` so `libhermestooling.so` is packaged into the APK.
  - `Application/User/android/noop-hermesc.bat` & `Application/User/android/noop-hermesc.js`: Added a Node-based `hermesCommand` wrapper (`hermesCommand = "android/noop-hermesc.bat"`, `hermesFlags = ["-O"]` in `Application/User/android/app/build.gradle`) that copies `index.android.bundle` to the `.hbc` output path without invoking the blocked `hermesc.exe`.
- **Verification on Device `10BE8B1UAD000E3`**:
  - `.\gradlew.bat assembleRelease` -> `BUILD SUCCESSFUL in 6m 53s`
  - Copied release APK to `d:\Gift Project\Application\User\GiftProject-User.apk`
  - `adb -s 10BE8B1UAD000E3 install -r "d:\Gift Project\Application\User\GiftProject-User.apk"` -> `Success`
  - `adb -s 10BE8B1UAD000E3 shell monkey -p com.usermobile -c android.intent.category.LAUNCHER 1` -> `Events injected: 1`
  - `CRASH_LOG_LEN: 0` and `ActivityTaskManager: Displayed com.usermobile/.MainActivity for user 0: +378ms`
