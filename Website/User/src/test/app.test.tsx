import { describe, it, expect } from 'vitest';
import { TRANSLATIONS } from '../i18n/translations';

describe('User Website i18n & config', () => {
  it('supports English and Tamil translations', () => {
    expect(TRANSLATIONS.en.moneyMoi).toBe('Money Moi');
    expect(TRANSLATIONS.ta.moneyMoi).toBeTruthy();
  });
});
