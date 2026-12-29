export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '₹0';
  }
  const num = Number(amount);
  try {
    return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  } catch {
    return `₹${Math.round(num)}`;
  }
};

export const formatNumber = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '0';
  }
  try {
    return Number(value).toLocaleString('en-IN');
  } catch {
    return String(value);
  }
};

export const formatDate = (value) => {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatStatusLabel = (status) => {
  if (!status) {
    return 'Pending';
  }
  return String(status)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

export const maskSensitiveValue = (val, visibleDigits = 4) => {
  if (!val) {
    return '—';
  }
  const str = String(val);
  if (str.length <= visibleDigits) {
    return str;
  }
  return `${'•'.repeat(Math.max(4, str.length - visibleDigits))}${str.slice(-visibleDigits)}`;
};
