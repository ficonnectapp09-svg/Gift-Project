import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LandingPage } from './pages/LandingPage';
const ForgotPasswordPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })));
const LoginPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage })));
const EventInvitationPage = lazy(() => import('./pages/EventInvitationPage').then((m) => ({ default: m.EventInvitationPage })));
const ScanQrPage = lazy(() => import('./pages/ScanQrPage').then((m) => ({ default: m.ScanQrPage })));
const GiftRelationshipsPage = lazy(() => import('./pages/EventLifecyclePages').then((m) => ({ default: m.GiftRelationshipsPage })));
const GiftsReceivedPage = lazy(() => import('./pages/EventLifecyclePages').then((m) => ({ default: m.GiftsReceivedPage })));
const MyEventHistoryPage = lazy(() => import('./pages/EventLifecyclePages').then((m) => ({ default: m.MyEventHistoryPage })));
const RegisterEventPage = lazy(() => import('./pages/EventLifecyclePages').then((m) => ({ default: m.RegisterEventPage })));
const UserEventsModulePage = lazy(() => import('./pages/UserEventsModulePage').then((m) => ({ default: m.UserEventsModulePage })));
const UserGiftsModulePage = lazy(() => import('./pages/UserGiftsModulePage').then((m) => ({ default: m.UserGiftsModulePage })));
const UserHistoryModulePage = lazy(() => import('./pages/UserHistoryModulePage').then((m) => ({ default: m.UserHistoryModulePage })));
const FamilyHistoryPage = lazy(() => import('./pages/UserPortalPages').then((m) => ({ default: m.FamilyHistoryPage })));
const HelpSupportPage = lazy(() => import('./pages/UserPortalPages').then((m) => ({ default: m.HelpSupportPage })));
const MyContributionsPage = lazy(() => import('./pages/UserPortalPages').then((m) => ({ default: m.MyContributionsPage })));
const MyInvitationsAndEventsPage = lazy(() => import('./pages/UserPortalPages').then((m) => ({ default: m.MyInvitationsAndEventsPage })));
const NotificationsPage = lazy(() => import('./pages/UserPortalPages').then((m) => ({ default: m.NotificationsPage })));
const ProfileSettingsPage = lazy(() => import('./pages/UserPortalPages').then((m) => ({ default: m.ProfileSettingsPage })));

function ProtectedUserRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading session...</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Layout>
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading page...</div>}>
              <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/invite/:slug" element={<EventInvitationPage />} />
              <Route path="/invite/:familySlug/:token" element={<EventInvitationPage />} />
              <Route path="/greet/:slug" element={<EventInvitationPage />} />
              <Route path="/scan" element={<ScanQrPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/help" element={<HelpSupportPage />} />

              <Route
                path="/invitations"
                element={
                  <ProtectedUserRoute>
                    <MyInvitationsAndEventsPage mode="invitations" />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/events"
                element={
                  <ProtectedUserRoute>
                    <UserEventsModulePage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/gifts"
                element={
                  <ProtectedUserRoute>
                    <UserGiftsModulePage defaultTab="received" />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedUserRoute>
                    <UserHistoryModulePage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/contributions"
                element={
                  <ProtectedUserRoute>
                    <MyContributionsPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/history/families"
                element={
                  <ProtectedUserRoute>
                    <FamilyHistoryPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedUserRoute>
                    <NotificationsPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedUserRoute>
                    <ProfileSettingsPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/events/register"
                element={
                  <ProtectedUserRoute>
                    <RegisterEventPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/my-events"
                element={
                  <ProtectedUserRoute>
                    <MyEventHistoryPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/gifts-received"
                element={
                  <ProtectedUserRoute>
                    <GiftsReceivedPage />
                  </ProtectedUserRoute>
                }
              />
              <Route
                path="/relationships"
                element={
                  <ProtectedUserRoute>
                    <GiftRelationshipsPage />
                  </ProtectedUserRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
