import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { ReferralCodePage } from './pages/referrals/ReferralCodePage';
import { FamilyReferralsPage } from './pages/referrals/FamilyReferralsPage';
import { WeddingsPage } from './pages/weddings/WeddingsPage';
import { OnboardingPage } from './pages/onboarding/OnboardingPage';
import { EarningsPage } from './pages/earnings/EarningsPage';
import { CommissionHistoryPage } from './pages/commissions/CommissionHistoryPage';
import { SettlementRequestsPage } from './pages/settlements/SettlementRequestsPage';
import { PaymentHistoryPage } from './pages/payments/PaymentHistoryPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { SupportPage } from './pages/support/SupportPage';
import { SettingsPage } from './pages/settings/SettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/referral-code" element={<ReferralCodePage />} />
                  <Route path="/referrals" element={<FamilyReferralsPage />} />
                  <Route path="/weddings" element={<WeddingsPage />} />
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/earnings" element={<EarningsPage />} />
                  <Route path="/commissions" element={<CommissionHistoryPage />} />
                  <Route path="/settlements" element={<SettlementRequestsPage />} />
                  <Route path="/payments" element={<PaymentHistoryPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/support" element={<SupportPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
