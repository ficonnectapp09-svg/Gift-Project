import {
  validateConfirmPassword,
  validateEmail,
  validateIdentifier,
  validatePassword,
  validatePhone,
  validatePositiveAmount,
  validateRequired,
} from '../src/validations/validators';

describe('validators', () => {
  test('validateIdentifier accepts valid email and mobile number', () => {
    expect(validateIdentifier('organizer@example.com')).toBeNull();
    expect(validateIdentifier('9876543210')).toBeNull();
    expect(validateIdentifier('+919876543210')).toBeNull();
  });

  test('validateIdentifier rejects empty or invalid input', () => {
    expect(validateIdentifier('')).toBeTruthy();
    expect(validateIdentifier('invalid@')).toBeTruthy();
    expect(validateIdentifier('12345')).toBeTruthy();
  });

  test('validateEmail and validatePhone', () => {
    expect(validateEmail('test@domain.com')).toBeNull();
    expect(validateEmail('bad-email')).toBeTruthy();
    expect(validatePhone('9876543210')).toBeNull();
    expect(validatePhone('123')).toBeTruthy();
  });

  test('validatePassword and validateConfirmPassword', () => {
    expect(validatePassword('secret123', 8)).toBeNull();
    expect(validatePassword('short', 8)).toBeTruthy();
    expect(validateConfirmPassword('secret123', 'secret123')).toBeNull();
    expect(validateConfirmPassword('secret123', 'different')).toBeTruthy();
  });

  test('validateRequired and validatePositiveAmount', () => {
    expect(validateRequired('Hello', 'Subject')).toBeNull();
    expect(validateRequired('   ', 'Subject')).toBe('Subject is required.');
    expect(validatePositiveAmount('500', 'Settlement')).toBeNull();
    expect(validatePositiveAmount('0', 'Settlement')).toBeTruthy();
    expect(validatePositiveAmount('-10', 'Settlement')).toBeTruthy();
  });
});
