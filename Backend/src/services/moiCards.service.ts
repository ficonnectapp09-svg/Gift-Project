import { Request } from 'express';
import QRCode from 'qrcode';
import {
  MoiCard,
  MoiCardBatch,
  MoiCardScan,
  SystemSetting,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { createQrTokenBundle, verifyQrPayloadString } from '../utils/cryptoTokens.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { assertFamilySideMatch, verifyFamilyBelongsToSide } from '../middleware/familyIsolation.js';
import { recordAuditLog } from './audit.service.js';

async function getDefaultSideColors(side: 'bride' | 'groom') {
  const setting = await SystemSetting.findOne({ settingKey: 'moi_card_colors' }).lean();
  const val = (setting?.value ?? {}) as Record<string, string>;
  if (side === 'bride') {
    return {
      cardColorHex: val.brideSideColorHex || '#be185d',
      accentColorHex: val.brideSideAccentHex || '#fff1f5',
    };
  }
  return {
    cardColorHex: val.groomSideColorHex || '#1d4ed8',
    accentColorHex: val.groomSideAccentHex || '#eff6ff',
  };
}

export async function listMoiCardBatches(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = {};
  if (req.user?.familySideScope) {
    filter.familySide = req.user.familySideScope;
  } else if (query.familySide && query.familySide !== 'both') {
    filter.familySide = String(query.familySide);
  }
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.status && query.status !== 'all') filter.status = String(query.status);

  return paginateQuery(
    MoiCardBatch,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: 'createdAt',
      sortOrder: 'desc',
    },
    [{ path: 'weddingId', select: 'weddingCode brideName groomName weddingDate' }]
  );
}

export async function listMoiCards(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = {};
  if (req.user?.familySideScope) {
    filter.familySide = req.user.familySideScope;
  } else if (query.familySide && query.familySide !== 'both') {
    filter.familySide = String(query.familySide);
  }
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.batchId) filter.batchId = String(query.batchId);
  if (query.status && query.status !== 'all') filter.status = String(query.status);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ cardId: rx }, { serialNumber: rx }, { templateName: rx }];
  }

  return paginateQuery(
    MoiCard,
    filter,
    {
      page: Number(query.page),
      limit: Number(query.limit),
      sortBy: String(query.sortBy || 'createdAt'),
      sortOrder: (query.sortOrder as 'asc' | 'desc') || 'desc',
      allowedSortFields: ['createdAt', 'cardId', 'serialNumber', 'status', 'scanCount'],
    },
    [
      { path: 'weddingId', select: 'weddingCode brideName groomName' },
      { path: 'batchId', select: 'batchCode templateName' },
      { path: 'assignedGuestId', select: 'guestCode fullName phone' },
    ]
  );
}

export async function createMoiCardBatch(
  input: {
    weddingId: string;
    familySide: 'bride' | 'groom';
    familyId?: string;
    templateName: string;
    cardColorHex?: string;
    accentColorHex?: string;
    quantity: number;
    serialPrefix?: string;
    autoIssue?: boolean;
    notes?: string;
  },
  req: Request
) {
  assertFamilySideMatch(input.familySide, input.familySide, req.user?.familySideScope);
  const wedding = await Wedding.findById(input.weddingId).lean();
  if (!wedding || wedding.isArchived) {
    throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');
  }
  if (input.familyId) {
    await verifyFamilyBelongsToSide(input.familyId, input.familySide);
  }

  const defaults = await getDefaultSideColors(input.familySide);
  const cardColorHex = input.cardColorHex || defaults.cardColorHex;
  const accentColorHex = input.accentColorHex || defaults.accentColorHex;
  const serialPrefix = (
    input.serialPrefix ||
    `${wedding.weddingCode}-${input.familySide === 'bride' ? 'BR' : 'GR'}`
  ).toUpperCase();

  const existingCount = await MoiCard.countDocuments({ weddingId: input.weddingId, familySide: input.familySide });
  const serialStart = existingCount + 1;
  const serialEnd = existingCount + input.quantity;
  const batchCode = generateCode('MCB');

  const batch = await MoiCardBatch.create({
    batchCode,
    weddingId: input.weddingId,
    familySide: input.familySide,
    familyId: input.familyId,
    templateName: input.templateName,
    cardColorHex,
    accentColorHex,
    quantity: input.quantity,
    serialPrefix,
    serialStart,
    serialEnd,
    status: input.autoIssue ? 'issued' : 'generated',
    issuedAt: input.autoIssue ? new Date() : undefined,
    generatedBy: req.user?.id,
    notes: input.notes,
  });

  const cardsToInsert = [];
  const qrPayloads: { cardId: string; qrPayloadString: string }[] = [];

  for (let seq = serialStart; seq <= serialEnd; seq += 1) {
    const padded = String(seq).padStart(4, '0');
    const serialNumber = `${serialPrefix}-${padded}`;
    const cardId = `MOI-${input.familySide === 'bride' ? 'B' : 'G'}-${serialNumber}`;
    const qrBundle = createQrTokenBundle({
      cardId,
      weddingId: input.weddingId,
      familySide: input.familySide,
    });

    cardsToInsert.push({
      cardId,
      serialNumber,
      batchId: batch._id,
      weddingId: input.weddingId,
      familySide: input.familySide,
      familyId: input.familyId,
      templateName: input.templateName,
      cardColorHex,
      accentColorHex,
      qrTokenId: qrBundle.qrTokenId,
      qrTokenHash: qrBundle.qrTokenHash,
      qrSignature: qrBundle.qrSignature,
      status: input.autoIssue ? 'active' : 'generated',
      issuedAt: input.autoIssue ? new Date() : undefined,
      issuedBy: input.autoIssue ? req.user?.id : undefined,
      activatedAt: input.autoIssue ? new Date() : undefined,
    });
    qrPayloads.push({ cardId, qrPayloadString: qrBundle.qrPayloadString });
  }

  const createdCards = await MoiCard.insertMany(cardsToInsert);

  await recordAuditLog({
    req,
    action: 'MOI_CARD_BATCH_CREATED',
    module: 'moi_cards',
    recordId: String(batch._id),
    newValues: { batchCode, quantity: input.quantity, familySide: input.familySide },
  });

  return { batch, cards: createdCards, qrPayloads };
}

export async function updateMoiCardStatus(
  id: string,
  input: { status: 'issued' | 'active' | 'inactive' | 'lost'; assignedGuestId?: string; reason?: string },
  req: Request
) {
  const card = await MoiCard.findById(id);
  if (!card) throw new AppError(404, 'Moi card not found', 'NOT_FOUND');
  assertFamilySideMatch(card.familySide, undefined, req.user?.familySideScope);

  const prevStatus = card.status;
  card.status = input.status;
  if (input.assignedGuestId) card.assignedGuestId = input.assignedGuestId as never;
  if (input.status === 'issued') {
    card.issuedAt = new Date();
    card.issuedBy = req.user?.id as never;
  } else if (input.status === 'active') {
    card.activatedAt = new Date();
  } else if (input.status === 'inactive') {
    card.deactivatedAt = new Date();
    card.deactivationReason = input.reason;
  } else if (input.status === 'lost') {
    card.lostReportedAt = new Date();
    card.deactivationReason = input.reason || 'Reported lost';
  }
  await card.save();

  await recordAuditLog({
    req,
    action: 'MOI_CARD_STATUS_UPDATED',
    module: 'moi_cards',
    recordId: id,
    previousValues: { status: prevStatus },
    newValues: { status: card.status },
    reason: input.reason,
  });

  return card;
}

export async function replaceLostMoiCard(lostCardId: string, reason: string | undefined, req: Request) {
  const lostCard = await MoiCard.findById(lostCardId);
  if (!lostCard) throw new AppError(404, 'Original moi card not found', 'NOT_FOUND');
  assertFamilySideMatch(lostCard.familySide, undefined, req.user?.familySideScope);
  if (lostCard.status === 'replaced' && lostCard.replacedByCardId) {
    throw new AppError(409, 'Card has already been replaced', 'ALREADY_REPLACED');
  }

  const newCardId = `${lostCard.cardId}-R${Date.now().toString().slice(-4)}`;
  const newSerial = `${lostCard.serialNumber}-R${Date.now().toString().slice(-4)}`;
  const qrBundle = createQrTokenBundle({
    cardId: newCardId,
    weddingId: String(lostCard.weddingId),
    familySide: lostCard.familySide,
  });

  const replacement = await MoiCard.create({
    cardId: newCardId,
    serialNumber: newSerial,
    batchId: lostCard.batchId,
    weddingId: lostCard.weddingId,
    familySide: lostCard.familySide,
    familyId: lostCard.familyId,
    assignedGuestId: lostCard.assignedGuestId,
    templateName: lostCard.templateName,
    cardColorHex: lostCard.cardColorHex,
    accentColorHex: lostCard.accentColorHex,
    qrTokenId: qrBundle.qrTokenId,
    qrTokenHash: qrBundle.qrTokenHash,
    qrSignature: qrBundle.qrSignature,
    status: 'active',
    issuedAt: new Date(),
    issuedBy: req.user?.id,
    activatedAt: new Date(),
    replacesCardId: lostCard._id,
  });

  lostCard.status = 'replaced';
  lostCard.lostReportedAt = lostCard.lostReportedAt ?? new Date();
  lostCard.deactivationReason = reason || 'Replaced due to loss/damage';
  lostCard.replacedByCardId = replacement._id;
  await lostCard.save();

  await recordAuditLog({
    req,
    action: 'MOI_CARD_REPLACED',
    module: 'moi_cards',
    recordId: lostCardId,
    previousValues: { cardId: lostCard.cardId, status: 'lost' },
    newValues: { replacementCardId: replacement.cardId },
    reason,
  });

  return { lostCard, replacement, qrPayloadString: qrBundle.qrPayloadString };
}

export async function verifyAndLogQrScan(
  input: {
    qrPayload?: string;
    cardId?: string;
    scanContext?: 'counter_check' | 'guest_lookup' | 'payment_intent_init' | 'audit_verify';
    collectionExecutiveId?: string;
    remarks?: string;
  },
  req: Request
) {
  let card = null;
  let signatureValid = false;

  if (input.qrPayload) {
    const verification = verifyQrPayloadString(input.qrPayload);
    if (!verification.valid || !verification.payload) {
      throw new AppError(400, 'QR token signature verification failed', 'INVALID_QR_SIGNATURE');
    }
    signatureValid = true;
    card = await MoiCard.findOne({ cardId: verification.payload.cardId }).select('+qrSignature');
    if (!card || card.qrTokenId !== verification.payload.tokenId) {
      throw new AppError(404, 'QR token does not match any active card record', 'QR_CARD_MISMATCH');
    }
  } else if (input.cardId) {
    card = await MoiCard.findOne({ cardId: input.cardId }).select('+qrSignature');
    signatureValid = Boolean(card);
  } else {
    throw new AppError(400, 'Provide qrPayload or cardId to scan', 'MISSING_SCAN_IDENTIFIER');
  }

  if (!card) {
    throw new AppError(404, 'Moi card not found', 'NOT_FOUND');
  }

  assertFamilySideMatch(card.familySide, undefined, req.user?.familySideScope);

  let verificationResult: 'valid' | 'inactive' | 'lost' | 'replaced' | 'invalid_signature' = 'valid';
  if (!signatureValid) verificationResult = 'invalid_signature';
  else if (card.status === 'lost') verificationResult = 'lost';
  else if (card.status === 'replaced') verificationResult = 'replaced';
  else if (!['active', 'issued'].includes(card.status)) verificationResult = 'inactive';

  card.scanCount += 1;
  card.lastScannedAt = new Date();
  await card.save();

  // Critical invariant: scanning a QR card ONLY records scan telemetry; it NEVER creates a MoiTransaction!
  const scanLog = await MoiCardScan.create({
    moiCardId: card._id,
    cardId: card.cardId,
    weddingId: card.weddingId,
    familySide: card.familySide,
    scannedByUserId: req.user?.id,
    collectionExecutiveId: input.collectionExecutiveId,
    verificationResult,
    scanContext: input.scanContext || 'counter_check',
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    remarks: input.remarks,
    scannedAt: new Date(),
  });

  const wedding = await Wedding.findById(card.weddingId)
    .select('weddingCode brideName groomName weddingDate venue status')
    .lean();

  return {
    verificationResult,
    paymentCreated: false,
    card: {
      id: String(card._id),
      cardId: card.cardId,
      serialNumber: card.serialNumber,
      familySide: card.familySide,
      cardColorHex: card.cardColorHex,
      status: card.status,
      scanCount: card.scanCount,
    },
    wedding,
    scanLog,
  };
}

export async function listCardScans(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.moiCardId) filter.moiCardId = String(query.moiCardId);
  if (query.familySide && query.familySide !== 'both') filter.familySide = String(query.familySide);

  return paginateQuery(
    MoiCardScan,
    filter,
    { page: Number(query.page), limit: Number(query.limit), sortBy: 'scannedAt', sortOrder: 'desc', allowedSortFields: ['scannedAt', 'createdAt'] },
    [
      { path: 'weddingId', select: 'weddingCode brideName groomName' },
      { path: 'scannedByUserId', select: 'name email' },
    ]
  );
}

export async function getBatchPrintSheet(batchId: string) {
  const batch = await MoiCardBatch.findById(batchId)
    .populate('weddingId', 'weddingCode brideName groomName weddingDate venue')
    .lean();
  if (!batch) throw new AppError(404, 'Moi card batch not found', 'NOT_FOUND');

  const cards = await MoiCard.find({ batchId }).select('+qrSignature').sort({ serialNumber: 1 }).lean();
  const printableCards = await Promise.all(
    cards.map(async (card) => {
      const payload = Buffer.from(
        JSON.stringify({
          v: 1,
          tokenId: card.qrTokenId,
          cardId: card.cardId,
          weddingId: String(card.weddingId),
          familySide: card.familySide,
          sig: card.qrSignature,
        }),
        'utf8'
      ).toString('base64url');

      const qrDataUrl = await QRCode.toDataURL(payload, { width: 220, margin: 1 });
      return {
        id: String(card._id),
        cardId: card.cardId,
        serialNumber: card.serialNumber,
        familySide: card.familySide,
        cardColorHex: card.cardColorHex,
        accentColorHex: card.accentColorHex,
        status: card.status,
        qrPayload: payload,
        qrDataUrl,
      };
    })
  );

  return { batch, cards: printableCards };
}
