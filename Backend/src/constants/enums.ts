export const FAMILY_SIDES = ['bride', 'groom', 'host'] as const;
export type FamilySide = (typeof FAMILY_SIDES)[number];

export const EVENT_STRUCTURES = ['single', 'dual'] as const;
export type EventStructure = (typeof EVENT_STRUCTURES)[number];

export const GOLD_PURITIES = ['22k', '24k', '18k'] as const;
export const CONTRIBUTION_TYPES = ['money_moi', 'product_gift', 'gold_gift', 'travel_gift'] as const;
export const GOLD_GIFT_STATUSES = ['pledged', 'paid', 'purchased', 'delivered', 'cancelled'] as const;
export const EVENT_REFERRAL_STATUSES = ['active', 'paused', 'expired'] as const;

export const WEDDING_STATUSES = [
  'draft',
  'pending_approval',
  'approved',
  'upcoming',
  'ongoing',
  'completed',
  'rejected',
  'cancelled',
] as const;

export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'suspended'] as const;

export const GUEST_RSVP_STATUSES = ['pending', 'accepted', 'declined', 'maybe'] as const;
export const GUEST_INVITATION_STATUSES = ['not_sent', 'queued', 'sent', 'delivered', 'failed'] as const;

export const MOI_CARD_STATUSES = ['generated', 'issued', 'active', 'inactive', 'lost', 'replaced'] as const;

export const MOI_PAYMENT_METHODS = [
  'digital_upi',
  'digital_card',
  'digital_netbanking',
  'qr_payment',
  'cash_moi',
  'physical_moi',
  'other_approved',
] as const;

export const MOI_TRANSACTION_CATEGORIES = ['digital', 'physical', 'cash', 'qr', 'other'] as const;

export const TRANSACTION_STATUSES = ['pending', 'processing', 'completed', 'failed', 'cancelled'] as const;
export const REFUND_STATUSES = ['none', 'requested', 'processing', 'refunded', 'rejected'] as const;
export const SETTLEMENT_STATUSES = ['unsettled', 'requested', 'processing', 'settled', 'on_hold'] as const;

export const GIFT_SPONSORSHIP_TYPES = ['full', 'partial'] as const;
export const GIFT_FULFILLMENT_STATUSES = [
  'open',
  'partially_funded',
  'fully_funded',
  'ordered',
  'shipped',
  'delivered',
  'cancelled',
] as const;

export const TRAVEL_PACKAGE_TYPES = [
  'domestic_honeymoon',
  'international_honeymoon',
  'open_date_travel',
  'family_trip',
  'tour_trip',
  'custom_travel',
] as const;

export const TRAVEL_BOOKING_STATUSES = [
  'fundraising',
  'goal_reached',
  'booking_requested',
  'confirmed',
  'cancelled',
  'refunded',
] as const;

export const INVITATION_CHANNELS = ['digital', 'physical', 'hybrid'] as const;
export const INVITATION_DESIGN_STATUSES = ['draft', 'pending_review', 'approved', 'changes_requested'] as const;
export const REMINDER_DAYS_OPTIONS = [7, 4, 1, 0] as const;

export const SUPPORT_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const SUPPORT_STATUSES = ['open', 'in_progress', 'escalated', 'resolved', 'closed'] as const;

export const NOTIFICATION_CHANNELS = ['in_app', 'email', 'sms', 'whatsapp'] as const;
