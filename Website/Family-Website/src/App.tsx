import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { USER_ROLES, getRoleDefaultDashboard } from './constants/roles';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';

import { LoginPage } from './pages/auth/LoginPage';
const ForgotResetPage = lazy(() => import('./pages/auth/OtpPage').then((m) => ({ default: m.ForgotResetPage })));
const OtpPage = lazy(() => import('./pages/auth/OtpPage').then((m) => ({ default: m.OtpPage })));
const UnauthorizedPage = lazy(() => import('./pages/auth/OtpPage').then((m) => ({ default: m.UnauthorizedPage })));
const FamilyDashboardPage = lazy(() => import('./pages/family/FamilyDashboardPage').then((m) => ({ default: m.FamilyDashboardPage })));
const FamilyGiftManagementPage = lazy(() => import('./pages/family/FamilyGiftManagementPage').then((m) => ({ default: m.FamilyGiftManagementPage })));
const GuestsPage = lazy(() => import('./pages/family/GuestsPage').then((m) => ({ default: m.GuestsPage })));
const CollectorsPage = lazy(() => import('./pages/family/CollectorsPage').then((m) => ({ default: m.CollectorsPage })));
const EventsInvitationsAttendancePage = lazy(() => import('./pages/family/EventsInvitationsAttendancePage').then((m) => ({ default: m.EventsInvitationsAttendancePage })));
const FamilyReportsPage = lazy(() => import('./pages/family/FamilyReportsPage').then((m) => ({ default: m.FamilyReportsPage })));
const CollectorDashboardPage = lazy(() => import('./pages/collector/CollectorDashboardPage').then((m) => ({ default: m.CollectorDashboardPage })));
const CollectorScanPage = lazy(() => import('./pages/collector/CollectorScanPage').then((m) => ({ default: m.CollectorScanPage })));
const CollectorHistoryPage = lazy(() => import('./pages/collector/CollectorHistoryReportsPage').then((m) => ({ default: m.CollectorHistoryPage })));
const CollectorReportsPage = lazy(() => import('./pages/collector/CollectorHistoryReportsPage').then((m) => ({ default: m.CollectorReportsPage })));
const HelpPage = lazy(() => import('./pages/shared/SharedPages').then((m) => ({ default: m.HelpPage })));
const NotificationsPage = lazy(() => import('./pages/shared/SharedPages').then((m) => ({ default: m.NotificationsPage })));
const ProfilePage = lazy(() => import('./pages/shared/SharedPages').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('./pages/shared/SharedPages').then((m) => ({ default: m.SettingsPage })));
const PublicGreetingPage = lazy(() => import('./pages/public/PublicGreetingPage').then((m) => ({ default: m.PublicGreetingPage })));

const FAMILY_ROLES = [USER_ROLES.BRIDE_FAMILY, USER_ROLES.GROOM_FAMILY, USER_ROLES.HOST_FAMILY];
const COLLECTOR_ROLES = [USER_ROLES.BRIDE_COLLECTOR, USER_ROLES.GROOM_COLLECTOR, USER_ROLES.HOST_COLLECTOR];
const ALL_ROLES = [...FAMILY_ROLES, ...COLLECTOR_ROLES];

function RootRedirect() {
  const { isAuthenticated, isBootstrapping, role } = useAuth();
  if (isBootstrapping) return null;
  if (!isAuthenticated || !role) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleDefaultDashboard(role)} replace />;
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading page...</div>}>
              <Routes>
              <Route path="/" element={<RootRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/greet/:slug" element={<PublicGreetingPage />} />
              <Route path="/otp" element={<OtpPage />} />
              <Route path="/forgot-password" element={<ForgotResetPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Bride & Groom Family Protected Routes */}
              <Route
                path="/family/dashboard"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyDashboardPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/guests"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><GuestsPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/gift"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyGiftManagementPage initialSection="overview" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/moi-cards"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyGiftManagementPage initialSection="moi-cards" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/collections"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyGiftManagementPage initialSection="collections" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/collectors"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><CollectorsPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/gifts"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyGiftManagementPage initialSection="registry" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/gold-gifts"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyGiftManagementPage initialSection="gold" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/honeymoon"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyGiftManagementPage initialSection="honeymoon" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/events"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><EventsInvitationsAttendancePage mode="events" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/invitations"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><EventsInvitationsAttendancePage mode="invitations" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/attendance"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><EventsInvitationsAttendancePage mode="attendance" /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/family/reports"
                element={
                  <ProtectedRoute allowedRoles={FAMILY_ROLES}>
                    <AppLayout><FamilyReportsPage /></AppLayout>
                  </ProtectedRoute>
                }
              />

              {/* Bride & Groom Moi Collector Protected Routes */}
              <Route
                path="/collector/dashboard"
                element={
                  <ProtectedRoute allowedRoles={COLLECTOR_ROLES}>
                    <AppLayout><CollectorDashboardPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/collector/scan"
                element={
                  <ProtectedRoute allowedRoles={COLLECTOR_ROLES}>
                    <AppLayout><CollectorScanPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/collector/history"
                element={
                  <ProtectedRoute allowedRoles={COLLECTOR_ROLES}>
                    <AppLayout><CollectorHistoryPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/collector/reports"
                element={
                  <ProtectedRoute allowedRoles={COLLECTOR_ROLES}>
                    <AppLayout><CollectorReportsPage /></AppLayout>
                  </ProtectedRoute>
                }
              />

              {/* Shared Authenticated Routes */}
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute allowedRoles={ALL_ROLES}>
                    <AppLayout><NotificationsPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={ALL_ROLES}>
                    <AppLayout><ProfilePage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowedRoles={ALL_ROLES}>
                    <AppLayout><SettingsPage /></AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/help"
                element={
                  <ProtectedRoute allowedRoles={ALL_ROLES}>
                    <AppLayout><HelpPage /></AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
