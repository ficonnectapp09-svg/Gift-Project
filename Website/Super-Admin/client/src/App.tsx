import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/FormField';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';

import { LoginPage } from './pages/LoginPage';
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const WeddingsPage = lazy(() => import('./pages/WeddingsPage').then((m) => ({ default: m.WeddingsPage })));
const WeddingDetailPage = lazy(() => import('./pages/WeddingDetailPage').then((m) => ({ default: m.WeddingDetailPage })));
const EventTypesPage = lazy(() => import('./pages/EventTypesPage').then((m) => ({ default: m.EventTypesPage })));
const GoldRatesPage = lazy(() => import('./pages/GoldRatesPage').then((m) => ({ default: m.GoldRatesPage })));
const OrganizersPage = lazy(() => import('./pages/OrganizersPage').then((m) => ({ default: m.OrganizersPage })));
const FamiliesPage = lazy(() => import('./pages/FamiliesPage').then((m) => ({ default: m.FamiliesPage })));
const GuestsPage = lazy(() => import('./pages/GuestsPage').then((m) => ({ default: m.GuestsPage })));
const MoiCardsPage = lazy(() => import('./pages/MoiCardsPage').then((m) => ({ default: m.MoiCardsPage })));
const MoiTransactionsPage = lazy(() => import('./pages/MoiTransactionsPage').then((m) => ({ default: m.MoiTransactionsPage })));
const GiftsPage = lazy(() => import('./pages/GiftsPage').then((m) => ({ default: m.GiftsPage })));
const TravelPage = lazy(() => import('./pages/TravelPage').then((m) => ({ default: m.TravelPage })));
const InvitationsPage = lazy(() => import('./pages/InvitationsPage').then((m) => ({ default: m.InvitationsPage })));
const CollectionExecutivesPage = lazy(() => import('./pages/CollectionExecutivesPage').then((m) => ({ default: m.CollectionExecutivesPage })));
const FinancePage = lazy(() => import('./pages/FinancePage').then((m) => ({ default: m.FinancePage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const SupportPage = lazy(() => import('./pages/SupportPage').then((m) => ({ default: m.SupportPage })));
const UsersAccessPage = lazy(() => import('./pages/UsersAccessPage').then((m) => ({ default: m.UsersAccessPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AuditLogsPage = lazy(() => import('./pages/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading page...</div>}>
              <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<ProtectedRoute requiredPermission="dashboard:read"><DashboardPage /></ProtectedRoute>} />
                <Route path="event-types" element={<ProtectedRoute requiredPermission="event_types:read"><EventTypesPage /></ProtectedRoute>} />
                <Route path="gold-rates" element={<ProtectedRoute requiredPermission="gold_gifts:read"><GoldRatesPage /></ProtectedRoute>} />
                <Route path="weddings" element={<ProtectedRoute requiredPermission="weddings:read"><WeddingsPage /></ProtectedRoute>} />
                <Route path="weddings/:id" element={<ProtectedRoute requiredPermission="weddings:read"><WeddingDetailPage /></ProtectedRoute>} />
                <Route path="organizers" element={<ProtectedRoute requiredPermission="organizers:read"><OrganizersPage /></ProtectedRoute>} />
                <Route path="bride-families" element={<ProtectedRoute requiredPermission="bride_families:read"><FamiliesPage side="bride" /></ProtectedRoute>} />
                <Route path="groom-families" element={<ProtectedRoute requiredPermission="groom_families:read"><FamiliesPage side="groom" /></ProtectedRoute>} />
                <Route path="guests" element={<ProtectedRoute requiredPermission="guests:read"><GuestsPage /></ProtectedRoute>} />
                <Route path="moi-cards" element={<ProtectedRoute requiredPermission="moi_cards:read"><MoiCardsPage /></ProtectedRoute>} />
                <Route path="moi-transactions" element={<ProtectedRoute requiredPermission="moi_transactions:read"><MoiTransactionsPage /></ProtectedRoute>} />
                <Route path="gifts" element={<ProtectedRoute requiredPermission="gifts:read"><GiftsPage /></ProtectedRoute>} />
                <Route path="travel" element={<ProtectedRoute requiredPermission="travel:read"><TravelPage /></ProtectedRoute>} />
                <Route path="invitations" element={<ProtectedRoute requiredPermission="invitations:read"><InvitationsPage /></ProtectedRoute>} />
                <Route path="collection-executives" element={<ProtectedRoute requiredPermission="collection_executives:read"><CollectionExecutivesPage /></ProtectedRoute>} />
                <Route path="finance" element={<ProtectedRoute requiredPermission="finance:read"><FinancePage /></ProtectedRoute>} />
                <Route path="reports" element={<ProtectedRoute requiredPermission="reports:read"><ReportsPage /></ProtectedRoute>} />
                <Route path="notifications" element={<ProtectedRoute requiredPermission="notifications:read"><NotificationsPage /></ProtectedRoute>} />
                <Route path="support" element={<ProtectedRoute requiredPermission="support:read"><SupportPage /></ProtectedRoute>} />
                <Route path="users" element={<ProtectedRoute requiredPermission="users:read"><UsersAccessPage /></ProtectedRoute>} />
                <Route path="settings" element={<ProtectedRoute requiredPermission="settings:read"><SettingsPage /></ProtectedRoute>} />
                <Route path="audit-logs" element={<ProtectedRoute requiredPermission="audit_logs:read"><AuditLogsPage /></ProtectedRoute>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
