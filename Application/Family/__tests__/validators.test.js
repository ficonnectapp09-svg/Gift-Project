import {
  validateIdentifier,
  validatePassword,
  validatePhone,
  validatePositiveAmount,
} from '../src/utils/validators';

describe('Validators', () => {
  test('validates email or mobile identifier', () => {
    expect(validateIdentifier('family@example.com')).toBeNull();
    expect(validateIdentifier('9876543210')).toBeNull();
    expect(validateIdentifier('bad')).not.toBeNull();
  });

  test('validates password length', () => {
    expect(validatePassword('secret123', 6)).toBeNull();
    expect(validatePassword('123', 6)).not.toBeNull();
  });

  test('validates phone numbers', () => {
    expect(validatePhone('9876543210', true)).toBeNull();
    expect(validatePhone('', false)).toBeNull();
    expect(validatePhone('12', true)).not.toBeNull();
  });

  test('validates positive Moi amounts', () => {
    expect(validatePositiveAmount('501')).toBeNull();
    expect(validatePositiveAmount('0')).not.toBeNull();
    expect(validatePositiveAmount('-10')).not.toBeNull();
  });
});
