import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { USER_ROLES, getRoleDefaultDashboard } from './constants/roles';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './components/AppLayout';

import { LoginPage } from './pages/auth/LoginPage';
import { ForgotResetPage, OtpPage, UnauthorizedPage } from './pages/auth/OtpPage';
import { FamilyDashboardPage } from './pages/family/FamilyDashboardPage';
import { FamilyGiftManagementPage } from './pages/family/FamilyGiftManagementPage';
import { GuestsPage } from './pages/family/GuestsPage';
import { CollectorsPage } from './pages/family/CollectorsPage';
import { EventsInvitationsAttendancePage } from './pages/family/EventsInvitationsAttendancePage';
import { FamilyReportsPage } from './pages/family/FamilyReportsPage';
import { CollectorDashboardPage } from './pages/collector/CollectorDashboardPage';
import { CollectorScanPage } from './pages/collector/CollectorScanPage';
import { CollectorHistoryPage, CollectorReportsPage } from './pages/collector/CollectorHistoryReportsPage';
import { HelpPage, NotificationsPage, ProfilePage, SettingsPage } from './pages/shared/SharedPages';
import { PublicGreetingPage } from './pages/public/PublicGreetingPage';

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
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
