import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier format.');

export function buildDateRangeFilter(field = 'createdAt', from?: string, to?: string): Record<string, unknown> {
  const range: Record<string, Date> = {};
  if (from) {
    const d = new Date(from);
    if (!Number.isNaN(d.getTime())) range.$gte = d;
  }
  if (to) {
    const d = new Date(to);
    if (!Number.isNaN(d.getTime())) {
      d.setHours(23, 59, 59, 999);
      range.$lte = d;
    }
  }
  return Object.keys(range).length > 0 ? { [field]: range } : {};
}

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'admin123',
  'welcome123',
  'letmein123',
]);

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(val: string): string {
  return String(val || '').trim().toLowerCase();
}

export function normalizeIndianPhone(val: string): string {
  const digits = String(val || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone(val: string): boolean {
  const national = normalizeIndianPhone(val);
  return /^[6-9]\d{9}$/.test(national);
}

export function isValidPincode(val: string): boolean {
  return /^\d{6}$/.test(String(val || '').trim());
}

export function validateNewPassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 72) return 'Password must not exceed 72 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/\d/.test(password)) return 'Password must include at least one number.';
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    return 'Please choose a stronger password that is not commonly used.';
  }
  return null;
}

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email address is required.')
  .regex(EMAIL_REGEX, 'Enter a valid email address.');

export const newPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must not exceed 72 characters.')
  .refine((v) => /[A-Z]/.test(v), 'Password must include at least one uppercase letter.')
  .refine((v) => /[a-z]/.test(v), 'Password must include at least one lowercase letter.')
  .refine((v) => /\d/.test(v), 'Password must include at least one number.')
  .refine((v) => !COMMON_WEAK_PASSWORDS.has(v.toLowerCase()), 'Please choose a stronger password.');

export const pincodeSchema = z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code.');
