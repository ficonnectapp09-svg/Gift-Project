import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { EventInvitationPage } from './pages/EventInvitationPage';
import { LandingPage } from './pages/LandingPage';
import { ScanQrPage } from './pages/ScanQrPage';
import {
  GiftRelationshipsPage,
  GiftsReceivedPage,
  MyEventHistoryPage,
  RegisterEventPage,
} from './pages/EventLifecyclePages';
import { UserEventsModulePage } from './pages/UserEventsModulePage';
import { UserGiftsModulePage } from './pages/UserGiftsModulePage';
import { UserHistoryModulePage } from './pages/UserHistoryModulePage';
import {
  FamilyHistoryPage,
  HelpSupportPage,
  MyContributionsPage,
  MyInvitationsAndEventsPage,
  NotificationsPage,
  ProfileSettingsPage,
} from './pages/UserPortalPages';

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
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
