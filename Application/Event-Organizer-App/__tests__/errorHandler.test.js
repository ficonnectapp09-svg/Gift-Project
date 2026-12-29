import { parseApiError } from '../src/utils/errorHandler';

describe('parseApiError', () => {
  test('handles 401 unauthorized response', () => {
    const result = parseApiError({ response: { status: 401, data: {} } });
    expect(result.status).toBe(401);
    expect(result.message).toContain('session has expired');
  });

  test('handles server message', () => {
    const result = parseApiError({
      response: { status: 400, data: { message: 'Invalid settlement amount' } },
    });
    expect(result.message).toBe('Invalid settlement amount');
  });

  test('handles canceled requests', () => {
    const result = parseApiError({ name: 'CanceledError' });
    expect(result.isCanceled).toBe(true);
  });
});
