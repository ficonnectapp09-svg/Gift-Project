import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/FormField';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';

import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { WeddingsPage } from './pages/WeddingsPage';
import { WeddingDetailPage } from './pages/WeddingDetailPage';
import { EventTypesPage } from './pages/EventTypesPage';
import { GoldRatesPage } from './pages/GoldRatesPage';
import { OrganizersPage } from './pages/OrganizersPage';
import { FamiliesPage } from './pages/FamiliesPage';
import { GuestsPage } from './pages/GuestsPage';
import { MoiCardsPage } from './pages/MoiCardsPage';
import { MoiTransactionsPage } from './pages/MoiTransactionsPage';
import { GiftsPage } from './pages/GiftsPage';
import { TravelPage } from './pages/TravelPage';
import { InvitationsPage } from './pages/InvitationsPage';
import { CollectionExecutivesPage } from './pages/CollectionExecutivesPage';
import { FinancePage } from './pages/FinancePage';
import { ReportsPage } from './pages/ReportsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SupportPage } from './pages/SupportPage';
import { UsersAccessPage } from './pages/UsersAccessPage';
import { SettingsPage } from './pages/SettingsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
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
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
