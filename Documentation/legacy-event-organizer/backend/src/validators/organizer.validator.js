import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Email or mobile number is required'),
  password: z.string().min(6, 'Password is required'),
});

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email('Valid email is required').optional(),
    identifier: z.string().trim().min(3).optional(),
  })
  .refine((d) => Boolean(d.email || d.identifier), {
    message: 'Email or identifier is required',
  });

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(10, 'Reset token is required'),
  newPassword: z.string().min(10, 'Password must be at least 10 characters'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password is required'),
  newPassword: z.string().min(10, 'New password must be at least 10 characters'),
});

export const createReferralSchema = z.object({
  referredContactName: z.string().trim().min(2).max(120),
  referredPhone: z.string().trim().min(7).max(20),
  referredEmail: z.string().trim().email().optional().or(z.literal('')),
  familySide: z.enum(['bride', 'groom']).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const followUpNoteSchema = z.object({
  note: z.string().trim().min(2).max(500),
});

export const settlementCreateSchema = z.object({
  requestedAmount: z.coerce.number().positive('Requested amount must be positive'),
  remarks: z.string().trim().max(400).optional(),
});

export const supportCreateSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(2000),
  category: z.enum(['wedding', 'moi_transaction', 'settlement', 'refund', 'moi_card', 'gift', 'travel', 'invitation', 'technical', 'other']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  weddingId: z.string().optional(),
});

export const supportReplySchema = z.object({
  note: z.string().trim().min(2).max(1000),
});
