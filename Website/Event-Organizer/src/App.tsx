import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LoginPage } from './pages/auth/LoginPage';
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const ReferralCodePage = lazy(() => import('./pages/referrals/ReferralCodePage').then((m) => ({ default: m.ReferralCodePage })));
const FamilyReferralsPage = lazy(() => import('./pages/referrals/FamilyReferralsPage').then((m) => ({ default: m.FamilyReferralsPage })));
const WeddingsPage = lazy(() => import('./pages/weddings/WeddingsPage').then((m) => ({ default: m.WeddingsPage })));
const OnboardingPage = lazy(() => import('./pages/onboarding/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const EarningsPage = lazy(() => import('./pages/earnings/EarningsPage').then((m) => ({ default: m.EarningsPage })));
const CommissionHistoryPage = lazy(() => import('./pages/commissions/CommissionHistoryPage').then((m) => ({ default: m.CommissionHistoryPage })));
const SettlementRequestsPage = lazy(() => import('./pages/settlements/SettlementRequestsPage').then((m) => ({ default: m.SettlementRequestsPage })));
const PaymentHistoryPage = lazy(() => import('./pages/payments/PaymentHistoryPage').then((m) => ({ default: m.PaymentHistoryPage })));
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const SupportPage = lazy(() => import('./pages/support/SupportPage').then((m) => ({ default: m.SupportPage })));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading page...</div>}>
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
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
