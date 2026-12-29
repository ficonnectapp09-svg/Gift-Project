/**
 * Input validation rules for authentication, profile, settlement, and support forms.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[0-9]{10,15}$/;

export const isValidEmail = (value) => EMAIL_REGEX.test(String(value || '').trim());

export const isValidPhone = (value) =>
  PHONE_REGEX.test(String(value || '').replace(/[\s()-]/g, ''));

export const validateIdentifier = (value) => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return 'Email address or mobile number is required.';
  }
  if (trimmed.includes('@')) {
    return isValidEmail(trimmed) ? null : 'Enter a valid email address.';
  }
  return isValidPhone(trimmed) ? null : 'Enter a valid mobile number (10-15 digits).';
};

export const validateEmail = (value) => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  return isValidEmail(trimmed) ? null : 'Enter a valid email address.';
};

export const validatePhone = (value) => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return 'Mobile number is required.';
  }
  return isValidPhone(trimmed) ? null : 'Enter a valid mobile number (10-15 digits).';
};

export const validatePassword = (value, minLength = 8) => {
  if (!value) {
    return 'Password is required.';
  }
  if (String(value).length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return null;
};

export const validateConfirmPassword = (password, confirmPassword) => {
  if (!confirmPassword) {
    return 'Please confirm your password.';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.';
  }
  return null;
};

export const validateRequired = (value, label = 'This field') => {
  if (value === null || value === undefined || String(value).trim() === '') {
    return `${label} is required.`;
  }
  return null;
};

export const validatePositiveAmount = (value, label = 'Amount') => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  const num = Number(trimmed);
  if (Number.isNaN(num) || num <= 0) {
    return `${label} must be greater than zero.`;
  }
  return null;
};
