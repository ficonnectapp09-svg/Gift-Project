export interface OrganizerUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  userType: 'organizer';
  avatarUrl?: string;
  lastLoginAt?: string;
}

export interface OrganizerProfile {
  _id?: string;
  id?: string;
  organizerCode: string;
  fullName: string;
  companyName?: string;
  email: string;
  phone: string;
  city?: string;
  district?: string;
  state?: string;
  address?: string;
  pincode?: string;
  profilePhotoUrl?: string;
  referralCode: string;
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'suspended';
  kycVerified: boolean;
  isActive: boolean;
  commissionRuleId?: {
    _id: string;
    ruleCode: string;
    name: string;
    calculationType: 'percentage' | 'fixed' | 'hybrid';
    percentageRate: number;
    fixedAmount: number;
  };
  bankDetails?: {
    accountHolderName?: string;
    bankName?: string;
    accountNumberMasked?: string;
    ifscCode?: string;
    upiId?: string;
  };
  createdAt?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
