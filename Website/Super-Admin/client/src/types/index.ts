export type FamilySide = 'bride' | 'groom';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  userType: string;
  role: {
    id: string;
    name: string;
    slug: string;
  };
  permissions: string[];
  familySideScope?: FamilySide | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface DashboardSummary {
  kpis: {
    totalWeddings: number;
    upcomingWeddings: number;
    completedWeddings: number;
    pendingApprovals: number;
    pendingApprovalsBreakdown: {
      weddings: number;
      organizers: number;
      brideFamilies: number;
      groomFamilies: number;
    };
    totalFamilies: number;
    brideFamiliesCount: number;
    groomFamiliesCount: number;
    totalOrganizers: number;
    totalGuests: number;
    moiCardsIssued: number;
    totalDigitalMoi: number;
    totalCashMoiRecorded: number;
    giftContributions: number;
    travelSponsorship: number;
    successfulPayments: number;
    pendingSettlements: number;
    pendingSettlementsCount: number;
    platformRevenue: number;
    organizerCommissionPayable: number;
    pendingRefunds: number;
    pendingRefundsCount: number;
  };
  charts: {
    weddingRegistrationTrends: { period: string; weddings: number }[];
    moiCollectionTrends: { period: string; totalAmount: number; transactions: number }[];
    onlineVsOfflineContributions: { channel: string; amount: number; count: number }[];
    paymentTrends: { period: string; grossAmount: number; netAmount: number; count: number }[];
    platformRevenueTrends: { period: string; revenue: number }[];
    organizerPerformance: {
      organizerId: string;
      organizerName: string;
      totalCommission: number;
      referredVolume: number;
      weddingsCount: number;
    }[];
    giftDistribution: { category: string; totalAmount: number; count: number }[];
    travelSponsorshipProgress: {
      travelType: string;
      confirmedAmount: number;
      targetAmount: number;
      contributions: number;
    }[];
  };
}
