import { z } from 'zod';
import {
  APPROVAL_STATUSES,
  FAMILY_SIDES,
  GIFT_FULFILLMENT_STATUSES,
  GUEST_INVITATION_STATUSES,
  GUEST_RSVP_STATUSES,
  INVITATION_CHANNELS,
  INVITATION_DESIGN_STATUSES,
  MOI_CARD_STATUSES,
  MOI_PAYMENT_METHODS,
  MOI_TRANSACTION_CATEGORIES,
  NOTIFICATION_CHANNELS,
  SUPPORT_PRIORITIES,
  SUPPORT_STATUSES,
  TRANSACTION_STATUSES,
  TRAVEL_BOOKING_STATUSES,
  TRAVEL_PACKAGE_TYPES,
  WEDDING_STATUSES,
} from '../constants/enums.js';
import { objectIdSchema, newPasswordSchema } from './common.validator.js';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: newPasswordSchema,
});

export const createWeddingSchema = z.object({
  brideName: z.string().min(2),
  groomName: z.string().min(2),
  weddingDate: z.string().min(4),
  weddingTime: z.string().min(2),
  venue: z.string().min(2),
  address: z.string().min(3),
  state: z.string().min(2),
  district: z.string().min(2),
  pincode: z.string().min(4).max(12),
  organizerId: objectIdSchema.optional(),
  referralCodeUsed: z.string().optional(),
  brideFamilyId: objectIdSchema.optional(),
  groomFamilyId: objectIdSchema.optional(),
  status: z.enum(WEDDING_STATUSES).optional(),
  reminderConfig: z
    .object({
      daysBefore: z.array(z.number().int().min(0).max(30)).default([7, 4, 1, 0]),
      channels: z.array(z.enum(['email', 'sms', 'whatsapp'])).default(['email', 'whatsapp']),
    })
    .optional(),
});

export const updateWeddingSchema = createWeddingSchema.partial();

export const weddingApprovalSchema = z.object({
  status: z.enum(WEDDING_STATUSES),
  remarks: z.string().optional(),
});

export const createOrganizerSchema = z.object({
  fullName: z.string().min(2),
  companyName: z.string().optional(),
  email: z.string().email(),
  phone: z.string().min(6),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  referralCode: z.string().min(4).max(20).optional(),
  commissionRuleId: objectIdSchema.optional(),
  kycVerified: z.boolean().optional(),
  notes: z.string().optional(),
  bankDetails: z
    .object({
      accountHolderName: z.string().optional(),
      bankName: z.string().optional(),
      accountNumberMasked: z.string().optional(),
      ifscCode: z.string().optional(),
      upiId: z.string().optional(),
    })
    .optional(),
});

export const approveOrganizerSchema = z.object({
  approvalStatus: z.enum(['approved', 'rejected', 'suspended']),
  rejectionReason: z.string().optional(),
});

export const createFamilySchema = z.object({
  familySide: z.enum(FAMILY_SIDES).optional(),
  familyHeadName: z.string().min(2),
  contactPersonName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(6),
  alternatePhone: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  assignedWeddings: z.array(objectIdSchema).optional(),
  accountStatus: z.enum(['active', 'inactive', 'suspended']).optional(),
  kycVerified: z.boolean().optional(),
  notes: z.string().optional(),
  bankDetails: z
    .object({
      accountHolderName: z.string().optional(),
      bankName: z.string().optional(),
      accountNumberMasked: z.string().optional(),
      ifscCode: z.string().optional(),
      upiId: z.string().optional(),
    })
    .optional(),
});

export const approveFamilySchema = z.object({
  approvalStatus: z.enum(['approved', 'rejected', 'suspended']),
  notes: z.string().optional(),
});

export const createGuestSchema = z.object({
  weddingId: objectIdSchema,
  familySide: z.enum(FAMILY_SIDES),
  familyId: objectIdSchema.optional(),
  fullName: z.string().min(2),
  phone: z.string().min(6),
  email: z.string().email().optional().or(z.literal('')),
  relationship: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  pincode: z.string().optional(),
  guestCategory: z.enum(['vip', 'family', 'friend', 'colleague', 'other']).optional(),
  invitedCount: z.coerce.number().int().min(1).optional(),
  invitationStatus: z.enum(GUEST_INVITATION_STATUSES).optional(),
  rsvpStatus: z.enum(GUEST_RSVP_STATUSES).optional(),
  attended: z.boolean().optional(),
  notes: z.string().optional(),
});

export const createMoiCardBatchSchema = z.object({
  weddingId: objectIdSchema,
  familySide: z.enum(FAMILY_SIDES),
  familyId: objectIdSchema.optional(),
  templateName: z.string().min(2),
  cardColorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  accentColorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  quantity: z.coerce.number().int().min(1).max(1000),
  serialPrefix: z.string().optional(),
  autoIssue: z.boolean().optional(),
  notes: z.string().optional(),
});

export const updateMoiCardStatusSchema = z.object({
  status: z.enum(['issued', 'active', 'inactive', 'lost'] as const satisfies readonly (typeof MOI_CARD_STATUSES)[number][]),
  assignedGuestId: objectIdSchema.optional(),
  reason: z.string().optional(),
});

export const scanMoiCardSchema = z.object({
  qrPayload: z.string().optional(),
  cardId: z.string().optional(),
  scanContext: z.enum(['counter_check', 'guest_lookup', 'payment_intent_init', 'audit_verify']).optional(),
  collectionExecutiveId: objectIdSchema.optional(),
  remarks: z.string().optional(),
});

export const createMoiTransactionSchema = z.object({
  weddingId: objectIdSchema,
  familySide: z.enum(FAMILY_SIDES),
  familyId: objectIdSchema.optional(),
  guestId: objectIdSchema.optional(),
  contributorName: z.string().min(2),
  contributorPhone: z.string().optional(),
  contributorCity: z.string().optional(),
  moiCardId: objectIdSchema.optional(),
  collectionExecutiveId: objectIdSchema.optional(),
  amount: z.coerce.number().positive(),
  category: z.enum(MOI_TRANSACTION_CATEGORIES),
  paymentMethod: z.enum(MOI_PAYMENT_METHODS),
  providerName: z.string().optional(),
  providerReference: z.string().optional(),
  transactionStatus: z.enum(TRANSACTION_STATUSES).optional(),
  transactedAt: z.string().optional(),
  notes: z.string().optional(),
});

export const createGiftRegistrySchema = z.object({
  weddingId: objectIdSchema,
  familySide: z.enum(FAMILY_SIDES),
  familyId: objectIdSchema.optional(),
  productId: objectIdSchema,
  requestedQuantity: z.coerce.number().int().min(1).optional(),
  targetAmount: z.coerce.number().positive().optional(),
  sponsorshipType: z.enum(['full', 'partial']).optional(),
  deliveryAddress: z.string().optional(),
  priority: z.enum(['high', 'normal', 'low']).optional(),
});

export const addContributionSchema = z.object({
  guestId: objectIdSchema.optional(),
  contributorName: z.string().min(2),
  contributorPhone: z.string().optional(),
  contributorEmail: z.string().email().optional().or(z.literal('')),
  familySide: z.enum(FAMILY_SIDES).optional(),
  amount: z.coerce.number().positive(),
  paymentMethod: z.string().min(2),
  providerReference: z.string().optional(),
  status: z.enum(TRANSACTION_STATUSES).optional(),
  isConfirmed: z.boolean().optional(),
  isEligible: z.boolean().optional(),
  message: z.string().optional(),
});

export const giftFulfillmentSchema = z.object({
  fulfillmentStatus: z.enum(GIFT_FULFILLMENT_STATUSES),
  fulfillmentNotes: z.string().optional(),
});

export const createTravelGoalSchema = z.object({
  weddingId: objectIdSchema,
  familySide: z.enum(['bride', 'groom', 'both']).optional(),
  familyId: objectIdSchema.optional(),
  partnerId: objectIdSchema.optional(),
  packageId: objectIdSchema.optional(),
  title: z.string().min(2),
  travelType: z.enum(TRAVEL_PACKAGE_TYPES),
  destination: z.string().min(2),
  targetAmount: z.coerce.number().positive(),
  preferredStartDate: z.string().optional(),
  preferredEndDate: z.string().optional(),
  isOpenDate: z.boolean().optional(),
  notes: z.string().optional(),
});

export const travelBookingStatusSchema = z.object({
  bookingStatus: z.enum(['booking_requested', 'confirmed', 'cancelled', 'refunded'] as const satisfies readonly (typeof TRAVEL_BOOKING_STATUSES)[number][]),
  bookingReference: z.string().optional(),
  cancellationReason: z.string().optional(),
});

export const createInvitationSchema = z.object({
  weddingId: objectIdSchema,
  familySide: z.enum(['bride', 'groom', 'both']).optional(),
  title: z.string().min(2),
  channelType: z.enum(INVITATION_CHANNELS),
  templateName: z.string().min(2),
  templateCategory: z.string().optional(),
  designPreviewUrl: z.string().optional(),
  shareSlug: z.string().optional(),
  eventMessage: z.string().optional(),
  reminderSchedule: z
    .object({
      enabled: z.boolean().default(true),
      daysBefore: z.array(z.number().int()).default([7, 4, 1, 0]),
      channels: z.array(z.enum(['email', 'sms', 'whatsapp'])).default(['email', 'whatsapp']),
    })
    .optional(),
});

export const reviewInvitationDesignSchema = z.object({
  designStatus: z.enum(INVITATION_DESIGN_STATUSES),
  designRemarks: z.string().optional(),
});

export const createCommissionRuleSchema = z.object({
  ruleCode: z.string().optional(),
  name: z.string().min(2),
  description: z.string().optional(),
  calculationType: z.enum(['percentage', 'fixed', 'hybrid']),
  percentageRate: z.coerce.number().min(0).max(100).default(0),
  fixedAmount: z.coerce.number().min(0).default(0),
  minEligibleAmount: z.coerce.number().min(0).default(0),
  maxCommissionCap: z.coerce.number().min(0).optional(),
  eligibleWeddingStatuses: z.array(z.string()).optional(),
  requiresKycVerified: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const createPlatformFeeRuleSchema = z.object({
  ruleCode: z.string().optional(),
  name: z.string().min(2),
  applicableModule: z.enum(['moi_transaction', 'gift_contribution', 'travel_contribution', 'settlement', 'all']),
  feeType: z.enum(['percentage', 'fixed', 'hybrid']),
  percentageRate: z.coerce.number().min(0).max(100).default(0),
  fixedFee: z.coerce.number().min(0).default(0),
  taxPercentage: z.coerce.number().min(0).max(100).default(18),
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const createSettlementRequestSchema = z.object({
  beneficiaryType: z.enum(['bride_family', 'groom_family', 'organizer', 'vendor', 'travel_partner']),
  beneficiaryId: objectIdSchema,
  weddingId: objectIdSchema.optional(),
  familySide: z.enum(FAMILY_SIDES).optional(),
  requestedAmount: z.coerce.number().positive(),
  sourceTransactionIds: z.array(objectIdSchema).optional(),
  remarks: z.string().optional(),
});

export const createRefundRequestSchema = z.object({
  sourceModule: z.enum(['moi_transaction', 'gift_contribution', 'travel_contribution', 'payment_transaction']),
  sourceRecordId: objectIdSchema,
  paymentTransactionId: objectIdSchema.optional(),
  weddingId: objectIdSchema.optional(),
  familySide: z.enum(FAMILY_SIDES).optional(),
  refundAmount: z.coerce.number().positive(),
  reason: z.string().min(3),
});

export const createSupportTicketSchema = z.object({
  subject: z.string().min(3),
  description: z.string().min(5),
  category: z.enum(['wedding', 'moi_transaction', 'settlement', 'refund', 'moi_card', 'gift', 'travel', 'invitation', 'technical', 'other']).optional(),
  requesterName: z.string().min(2),
  requesterEmail: z.string().email(),
  requesterPhone: z.string().optional(),
  requesterType: z.enum(['bride_family', 'groom_family', 'organizer', 'collection_executive', 'guest', 'vendor', 'internal']).optional(),
  weddingId: objectIdSchema.optional(),
  priority: z.enum(SUPPORT_PRIORITIES).optional(),
});

export const updateSupportTicketSchema = z.object({
  status: z.enum(SUPPORT_STATUSES).optional(),
  priority: z.enum(SUPPORT_PRIORITIES).optional(),
  assignedTo: objectIdSchema.nullable().optional(),
  escalatedTo: objectIdSchema.optional(),
  escalationReason: z.string().optional(),
  internalNote: z.string().optional(),
  resolutionSummary: z.string().optional(),
});

export const sendNotificationSchema = z.object({
  channel: z.enum(NOTIFICATION_CHANNELS).default('in_app'),
  recipientUserId: objectIdSchema.optional(),
  recipientEmail: z.string().email().optional().or(z.literal('')),
  recipientPhone: z.string().optional(),
  title: z.string().min(2),
  message: z.string().min(2),
  templateKey: z.string().optional(),
  module: z.string().optional(),
});

export const createAdminUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(10),
  roleId: objectIdSchema,
  customPermissions: z.array(z.string()).optional(),
  deniedPermissions: z.array(z.string()).optional(),
  familySideScope: z.enum(FAMILY_SIDES).nullable().optional(),
});
