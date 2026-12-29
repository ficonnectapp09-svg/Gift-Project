import crypto from 'node:crypto';
import { getEnv } from '../config/env.js';
import { FamilySide } from '../constants/enums.js';

export interface SignedQrPayload {
  tokenId: string;
  cardId: string;
  weddingId: string;
  familySide: FamilySide;
}

export function createQrTokenBundle(cardData: Omit<SignedQrPayload, 'tokenId'>): {
  qrTokenId: string;
  qrTokenHash: string;
  qrSignature: string;
  qrPayloadString: string;
} {
  const secret = getEnv().QR_HMAC_SECRET;
  const qrTokenId = crypto.randomUUID();
  const canonicalPayload = JSON.stringify({
    tokenId: qrTokenId,
    cardId: cardData.cardId,
    weddingId: cardData.weddingId,
    familySide: cardData.familySide,
  });

  const qrSignature = crypto.createHmac('sha256', secret).update(canonicalPayload).digest('hex');
  const qrTokenHash = crypto.createHash('sha256').update(`${qrTokenId}:${qrSignature}`).digest('hex');
  const qrPayloadString = Buffer.from(
    JSON.stringify({
      v: 1,
      tokenId: qrTokenId,
      cardId: cardData.cardId,
      weddingId: cardData.weddingId,
      familySide: cardData.familySide,
      sig: qrSignature,
    }),
    'utf8'
  ).toString('base64url');

  return { qrTokenId, qrTokenHash, qrSignature, qrPayloadString };
}

export function verifyQrPayloadString(qrPayloadString: string): {
  valid: boolean;
  payload?: SignedQrPayload & { sig: string };
} {
  try {
    const decoded = JSON.parse(Buffer.from(qrPayloadString, 'base64url').toString('utf8')) as {
      v?: number;
      tokenId?: string;
      cardId?: string;
      weddingId?: string;
      familySide?: 'bride' | 'groom';
      sig?: string;
    };

    if (
      decoded.v !== 1 ||
      !decoded.tokenId ||
      !decoded.cardId ||
      !decoded.weddingId ||
      !decoded.familySide ||
      !decoded.sig
    ) {
      return { valid: false };
    }

    const secret = getEnv().QR_HMAC_SECRET;
    const canonicalPayload = JSON.stringify({
      tokenId: decoded.tokenId,
      cardId: decoded.cardId,
      weddingId: decoded.weddingId,
      familySide: decoded.familySide,
    });
    const expectedSig = crypto.createHmac('sha256', secret).update(canonicalPayload).digest('hex');

    const sigBuf = Buffer.from(decoded.sig, 'hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return { valid: false };
    }

    return {
      valid: true,
      payload: {
        tokenId: decoded.tokenId,
        cardId: decoded.cardId,
        weddingId: decoded.weddingId,
        familySide: decoded.familySide,
        sig: decoded.sig,
      },
    };
  } catch {
    return { valid: false };
  }
}

export function verifyWebhookSignature(
  provider: 'razorpay' | 'stripe',
  rawBody: Buffer | string,
  signatureHeader: string,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) {
    return false;
  }

  const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;

  if (provider === 'razorpay') {
    const expected = crypto.createHmac('sha256', webhookSecret).update(bodyStr).digest('hex');
    const a = Buffer.from(signatureHeader, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  // Stripe signature header format: t=timestamp,v1=signature
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return idx > 0 ? [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()] : [kv, ''];
    })
  );
  if (!parts.t || !parts.v1) {
    return false;
  }
  const signedPayload = `${parts.t}.${bodyStr}`;
  const expected = crypto.createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');
  const a = Buffer.from(parts.v1, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
