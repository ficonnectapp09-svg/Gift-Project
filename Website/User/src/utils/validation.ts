export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const WEAK_PASSWORDS = new Set([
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

export function normalizeEmail(val: string): string {
  return String(val || '').trim().toLowerCase();
}

export function validateEmail(val: string, required = true): string {
  const clean = normalizeEmail(val);
  if (!clean) return required ? 'Email address is required.' : '';
  if (/\s/.test(clean) || !EMAIL_REGEX.test(clean)) return 'Enter a valid email address.';
  return '';
}

export function normalizeIndianPhone(val: string): string {
  const digits = String(val || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}

export function validateIndianPhone(val: string, required = true): string {
  const raw = String(val || '').trim();
  if (!raw) return required ? 'Mobile number is required.' : '';
  const national = normalizeIndianPhone(raw);
  if (!/^[6-9]\d{9}$/.test(national)) return 'Enter a valid 10-digit Indian mobile number.';
  return '';
}

export function getPasswordStrength(password: string): { score: number; label: string } {
  const p = String(password || '');
  if (!p) return { score: 0, label: '' };
  let score = 0;
  if (p.length >= 8) score += 1;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score += 1;
  if (/\d/.test(p)) score += 1;
  if (/[^A-Za-z0-9]/.test(p) && p.length >= 10) score += 1;
  const labels = ['Weak', 'Fair', 'Good', 'Strong'];
  return { score, label: labels[Math.max(0, Math.min(3, score - 1))] };
}

export function validateNewPassword(password: string): string {
  const p = String(password || '');
  if (!p) return 'Password is required.';
  if (p.length < 8) return 'Password must be at least 8 characters long.';
  if (p.length > 72) return 'Password must not exceed 72 characters.';
  if (!/[A-Z]/.test(p)) return 'Include at least one uppercase letter.';
  if (!/[a-z]/.test(p)) return 'Include at least one lowercase letter.';
  if (!/\d/.test(p)) return 'Include at least one number.';
  if (WEAK_PASSWORDS.has(p.toLowerCase())) return 'Choose a stronger password.';
  return '';
}

export function validatePincode(val: string, required = true): string {
  const clean = String(val || '').trim();
  if (!clean) return required ? 'PIN code is required.' : '';
  if (!/^\d{6}$/.test(clean)) return 'Enter a valid 6-digit PIN code.';
  return '';
}
