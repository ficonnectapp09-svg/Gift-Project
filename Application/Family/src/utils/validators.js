export const validateRequired = (value, label = 'This field') => {
  if (value === null || value === undefined || String(value).trim() === '') {
    return `${label} is required.`;
  }
  return null;
};

export const validateIdentifier = (value) => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return 'Email or mobile number is required.';
  }
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  const isPhone = /^[0-9+\-\s]{8,15}$/.test(trimmed);
  if (!isEmail && !isPhone) {
    return 'Enter a valid email address or mobile number.';
  }
  return null;
};

export const validatePassword = (value, minLength = 6) => {
  if (!value) {
    return 'Password is required.';
  }
  if (String(value).length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return null;
};

export const validatePhone = (value, required = true) => {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return required ? 'Mobile number is required.' : null;
  }
  if (!/^[0-9+\-\s]{8,15}$/.test(trimmed)) {
    return 'Enter a valid mobile number.';
  }
  return null;
};

export const validatePositiveAmount = (value, label = 'Amount') => {
  const num = Number(value);
  if (!value || Number.isNaN(num) || num <= 0) {
    return `${label} must be greater than zero.`;
  }
  return null;
};
