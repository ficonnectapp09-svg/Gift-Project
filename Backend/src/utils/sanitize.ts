const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeValue<T>(input: T): T {
  if (input === null || input === undefined) {
    return input;
  }
  if (typeof input === 'string') {
    return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim() as unknown as T;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeValue(item)) as unknown as T;
  }
  if (typeof input === 'object' && !(input instanceof Date)) {
    const output: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.') || BLOCKED_KEYS.has(key)) {
        continue;
      }
      output[key] = sanitizeValue(value);
    }
    return output as T;
  }
  return input;
}
