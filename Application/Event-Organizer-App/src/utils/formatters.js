/**
 * Formatting helpers for currency, dates, numbers, and display strings.
 * Note: Never calculate authoritative financial amounts on the client.
 * These helpers only format values returned by the backend API.
 */

export const formatCurrency = (amount, currency = 'INR', locale = 'en-IN') => {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(Number(amount));
  } catch {
    return `${currency} ${Number(amount).toFixed(2)}`;
  }
};

export const formatNumber = (value, locale = 'en-IN') => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '—';
  }
  try {
    return new Intl.NumberFormat(locale).format(Number(value));
  } catch {
    return String(value);
  }
};

export const formatDate = (dateInput, options = {}) => {
  if (!dateInput) {
    return '—';
  }
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return String(dateInput);
  }
  try {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      ...options,
    });
  } catch {
    return date.toISOString().split('T')[0];
  }
};

export const formatDateTime = (dateInput) => {
  if (!dateInput) {
    return '—';
  }
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return String(dateInput);
  }
  try {
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toISOString();
  }
};

export const formatStatusLabel = (status) => {
  if (!status || typeof status !== 'string') {
    return 'Unknown';
  }
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

export const maskSensitiveValue = (value, visibleDigits = 4) => {
  if (!value || typeof value !== 'string') {
    return '—';
  }
  if (value.length <= visibleDigits) {
    return value;
  }
  return `${'•'.repeat(Math.max(4, value.length - visibleDigits))}${value.slice(-visibleDigits)}`;
};
