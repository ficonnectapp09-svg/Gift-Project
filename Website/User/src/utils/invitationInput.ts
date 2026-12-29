export interface ParsedInvitationInput {
  valid: boolean;
  targetPath?: string;
  error?: string;
}

const INVALID_TOKEN_RE = /[\s<>"'`\\]/;

export function parseInvitationInput(raw: string): ParsedInvitationInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter an invitation code, QR token, or invitation link.' };
  }

  // Handle full URLs or path-like inputs
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('/invite/') || trimmed.includes('/greet/') || trimmed.includes('?ref=')) {
    try {
      const url = /^https?:\/\//i.test(trimmed)
        ? new URL(trimmed)
        : new URL(trimmed.startsWith('/') ? `https://placeholder.local${trimmed}` : `https://placeholder.local/${trimmed}`);

      const refParam = url.searchParams.get('ref')?.trim() || '';
      const pathMatch = url.pathname.match(/\/(?:invite|greet)\/(.+)$/i);

      if (pathMatch && pathMatch[1]) {
        const segments = pathMatch[1]
          .split('/')
          .map((s) => decodeURIComponent(s).trim())
          .filter(Boolean);

        if (segments.length === 0 || segments.length > 2 || segments.some((s) => INVALID_TOKEN_RE.test(s))) {
          return { valid: false, error: 'Invalid or malformed invitation link.' };
        }

        const encodedPath = segments.map((s) => encodeURIComponent(s)).join('/');
        const qs = refParam && !INVALID_TOKEN_RE.test(refParam) ? `?ref=${encodeURIComponent(refParam)}` : '';
        return { valid: true, targetPath: `/invite/${encodedPath}${qs}` };
      }

      if (refParam && !INVALID_TOKEN_RE.test(refParam)) {
        return { valid: true, targetPath: `/invite/${encodeURIComponent(refParam)}?ref=${encodeURIComponent(refParam)}` };
      }

      return { valid: false, error: 'Unsupported invitation URL. Paste a valid /invite/ link or referral code.' };
    } catch {
      return { valid: false, error: 'Invalid or malformed invitation URL.' };
    }
  }

  // Plain referral code, QR token, or event slug
  if (trimmed.length < 2 || trimmed.length > 160 || INVALID_TOKEN_RE.test(trimmed)) {
    return { valid: false, error: 'Invalid invitation code format. Remove spaces or special characters and try again.' };
  }

  return { valid: true, targetPath: `/invite/${encodeURIComponent(trimmed)}` };
}
