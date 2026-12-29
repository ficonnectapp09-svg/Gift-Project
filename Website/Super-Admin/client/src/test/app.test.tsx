import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { FamiliesPage } from '../pages/FamiliesPage';
import { Sidebar } from '../components/layout/Sidebar';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import * as modules from '../api/modules';

const mockLogin = vi.fn();
const mockHasPermission = vi.fn();
let mockCurrentUser: Record<string, unknown> | null = {
  id: 'u1',
  name: 'Test Admin',
  email: 'admin@test.com',
  userType: 'admin',
  role: { id: 'r1', name: 'Super Admin', slug: 'super_admin' },
  permissions: ['dashboard:read', 'weddings:read'],
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: mockCurrentUser,
    loading: false,
    login: mockLogin,
    logout: vi.fn(),
    refreshProfile: vi.fn(),
    hasPermission: mockHasPermission,
  }),
}));

describe('Super Admin React Frontend UI Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentUser = {
      id: 'u1',
      name: 'Test Admin',
      email: 'admin@test.com',
      userType: 'admin',
      role: { id: 'r1', name: 'Super Admin', slug: 'super_admin' },
      permissions: ['dashboard:read', 'weddings:read', 'reports:read', 'bride_families:read'],
    };
    mockHasPermission.mockImplementation((perm: string) =>
      ['dashboard:read', 'weddings:read', 'reports:read', 'bride_families:read'].includes(perm)
    );
  });

  it('redirects unauthenticated users from protected routes to /login', () => {
    mockCurrentUser = null;
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/login" element={<div>Login Screen Target</div>} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>Secret Dashboard</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen Target')).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
  });

  it('blocks unauthorized users lacking required permission on ProtectedRoute', () => {
    mockHasPermission.mockReturnValue(false);
    render(
      <MemoryRouter>
        <ProtectedRoute requiredPermission="finance:settle">
          <div>Finance Secret</div>
        </ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Finance Secret')).not.toBeInTheDocument();
  });

  it('renders LoginPage and submits admin credentials', async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    render(
      <MemoryRouter>
        <ToastProvider>
          <LoginPage />
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('admin@company.com'), {
      target: { value: 'super@moi.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), {
      target: { value: 'StrongPassword123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in to super admin/i }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('super@moi.com', 'StrongPassword123');
    });
  });

  it('filters Sidebar navigation links by user permissions', () => {
    render(
      <MemoryRouter>
        <Sidebar open onClose={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Weddings')).toBeInTheDocument();
    expect(screen.getByText('Reports & Analytics')).toBeInTheDocument();
    expect(screen.queryByText('Finance & Settlements')).not.toBeInTheDocument();
  });

  it('renders DashboardPage with real API-fetched KPIs', async () => {
    vi.spyOn(modules.dashboardApi, 'summary').mockResolvedValueOnce({
      kpis: {
        totalWeddings: 12,
        upcomingWeddings: 7,
        completedWeddings: 4,
        pendingApprovals: 3,
        pendingApprovalsBreakdown: { weddings: 1, organizers: 1, brideFamilies: 1, groomFamilies: 0 },
        totalFamilies: 20,
        brideFamiliesCount: 10,
        groomFamiliesCount: 10,
        totalOrganizers: 5,
        totalGuests: 450,
        moiCardsIssued: 300,
        totalDigitalMoi: 125000,
        totalCashMoiRecorded: 85000,
        giftContributions: 42000,
        travelSponsorship: 65000,
        successfulPayments: 95,
        pendingSettlements: 15000,
        pendingSettlementsCount: 2,
        platformRevenue: 11200,
        organizerCommissionPayable: 6400,
        pendingRefunds: 1500,
        pendingRefundsCount: 1,
      },
      charts: {
        weddingRegistrationTrends: [],
        moiCollectionTrends: [],
        onlineVsOfflineContributions: [],
        paymentTrends: [],
        platformRevenueTrends: [],
        organizerPerformance: [],
        giftDistribution: [],
        travelSponsorshipProgress: [],
      },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <DashboardPage />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Total Weddings')).toBeInTheDocument();
      expect(screen.getByText('12')).toBeInTheDocument();
      expect(screen.getByText('Organizer Commission Payable')).toBeInTheDocument();
      expect(screen.getByText('Pending Refunds')).toBeInTheDocument();
    });
  });

  it('renders isolated Bride Family Management view querying only /bride-families', async () => {
    const spy = vi.spyOn(modules.brideFamiliesApi, 'list').mockResolvedValueOnce({
      items: [
        {
          _id: 'bf1',
          familyCode: 'BRD-261209-001',
          familyHeadName: 'Sundar Rajan',
          contactPersonName: 'Meena',
          phone: '9000011111',
          assignedWeddings: [],
          approvalStatus: 'approved',
          accountStatus: 'active',
        },
      ],
      pagination: { page: 1, limit: 15, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
    });

    render(
      <MemoryRouter>
        <ToastProvider>
          <FamiliesPage side="bride" />
        </ToastProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(screen.getByText('Bride Family Management')).toBeInTheDocument();
      expect(screen.getByText('Sundar Rajan')).toBeInTheDocument();
    });
  });
});
