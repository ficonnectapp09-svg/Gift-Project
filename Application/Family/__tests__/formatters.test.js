import {
  formatCurrency,
  formatNumber,
  formatStatusLabel,
  maskSensitiveValue,
} from '../src/utils/formatters';

describe('Formatters', () => {
  test('formats INR currency', () => {
    expect(formatCurrency(1000)).toBe('₹1,000');
    expect(formatCurrency(null)).toBe('₹0');
  });

  test('formats numbers and status labels', () => {
    expect(formatNumber(2500)).toBe('2,500');
    expect(formatStatusLabel('verification_required')).toBe('Verification Required');
  });

  test('masks sensitive strings', () => {
    expect(maskSensitiveValue('1234567890', 4)).toBe('••••••7890');
  });
});
