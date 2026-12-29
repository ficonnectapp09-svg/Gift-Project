import {
  formatCurrency,
  formatNumber,
  formatStatusLabel,
  maskSensitiveValue,
} from '../src/utils/formatters';

describe('formatters', () => {
  test('formatCurrency handles null/NaN safely', () => {
    expect(formatCurrency(null)).toBe('—');
    expect(formatCurrency(undefined)).toBe('—');
    expect(formatCurrency('abc')).toBe('—');
    expect(formatCurrency(1500)).toContain('1,500');
  });

  test('formatNumber formats numbers and handles null', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatNumber(42)).toBe('42');
  });

  test('formatStatusLabel formats snake_case', () => {
    expect(formatStatusLabel('in_progress')).toBe('In Progress');
    expect(formatStatusLabel('approved')).toBe('Approved');
    expect(formatStatusLabel(null)).toBe('Unknown');
  });

  test('maskSensitiveValue masks account and KYC numbers', () => {
    expect(maskSensitiveValue('123456789012')).toBe('••••••••9012');
    expect(maskSensitiveValue('')).toBe('—');
  });
});
