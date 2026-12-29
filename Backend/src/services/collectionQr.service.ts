import crypto from 'node:crypto';
import { Types } from 'mongoose';
import { CollectionQr, Wedding } from '../models/index.js';
import type { ICollectionQr } from '../models/CollectionQr.js';
import { FamilySide } from '../constants/enums.js';

export async function getOrCreateActiveCollectionQr(params: {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  familyId?: Types.ObjectId | string;
  createdBy?: Types.ObjectId | string;
}): Promise<ICollectionQr> {
  const existing = await CollectionQr.findOne({
    weddingId: params.weddingId,
    familySide: params.familySide,
    status: 'active',
  });
  if (existing) {
    return existing;
  }

  const wedding = await Wedding.findById(params.weddingId).lean();
  const codeBase = (wedding?.weddingCode || String(params.weddingId).slice(-6)).toLowerCase().replace(/[^a-z0-9]/g, '');
  const rand = crypto.randomBytes(4).toString('hex');
  const publicSlug = `${codeBase}-${params.familySide}-${rand}`;
  const qrTokenId = `CQR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const qrCodeId = `QR-${params.familySide.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
  const qrPayload = JSON.stringify({
    type: 'family_collection_qr',
    qrTokenId,
    publicSlug,
    weddingId: String(params.weddingId),
    familySide: params.familySide,
  });

  return CollectionQr.create({
    qrCodeId,
    weddingId: params.weddingId,
    familySide: params.familySide,
    familyId: params.familyId,
    publicSlug,
    qrTokenId,
    qrPayload,
    status: 'active',
    createdBy: params.createdBy,
  });
}

export async function rotateCollectionQr(params: {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  familyId?: Types.ObjectId | string;
  reason?: string;
  createdBy?: Types.ObjectId | string;
}): Promise<ICollectionQr> {
  const current = await CollectionQr.findOne({
    weddingId: params.weddingId,
    familySide: params.familySide,
    status: 'active',
  });

  if (current) {
    current.status = 'replaced';
    current.blockedAt = new Date();
    current.blockReason = params.reason || 'Rotated by authorized user';
    await current.save();
  }

  const fresh = await getOrCreateActiveCollectionQr(params);
  if (current) {
    current.replacedByQrId = fresh._id;
    await current.save();
  }
  return fresh;
}
