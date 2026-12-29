import { Types } from 'mongoose';
import { Contributor } from '../models/index.js';
import type { IContributor } from '../models/Contributor.js';
import { CONTRIBUTION_TYPES, FamilySide } from '../constants/enums.js';

export interface UpsertContributorInput {
  weddingId: Types.ObjectId | string;
  familySide: FamilySide;
  familyId?: Types.ObjectId | string;
  fullName: string;
  phone?: string;
  email?: string;
  familyGroupName?: string;
  city?: string;
  contributionType: (typeof CONTRIBUTION_TYPES)[number];
  amount: number;
}

/**
 * Automatically creates or updates a Contributor record when a valid money or gift
 * contribution is recorded, replacing manual Add Guest workflows.
 */
export async function upsertContributorFromContribution(
  input: UpsertContributorInput
): Promise<IContributor> {
  const normalizedName = input.fullName.trim();
  const normalizedPhone = input.phone?.trim() || undefined;
  const query: Record<string, unknown> = {
    weddingId: input.weddingId,
    familySide: input.familySide,
  };
  if (normalizedPhone) {
    query.phone = normalizedPhone;
  } else {
    query.fullName = new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  }

  const existing = await Contributor.findOne(query);
  if (existing) {
    if (!existing.contributionTypes.includes(input.contributionType)) {
      existing.contributionTypes.push(input.contributionType);
    }
    if (input.familyGroupName && !existing.familyGroupName) {
      existing.familyGroupName = input.familyGroupName;
    }
    if (input.city && !existing.city) {
      existing.city = input.city;
    }
    existing.totalContributedAmount = Number(existing.totalContributedAmount || 0) + Math.max(0, Number(input.amount || 0));
    existing.contributionCount = Number(existing.contributionCount || 0) + 1;
    existing.lastContributedAt = new Date();
    await existing.save();
    return existing;
  }

  const code = `CTR-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  return Contributor.create({
    contributorCode: code,
    weddingId: input.weddingId,
    familySide: input.familySide,
    familyId: input.familyId,
    fullName: normalizedName,
    phone: normalizedPhone,
    email: input.email?.trim().toLowerCase() || undefined,
    familyGroupName: input.familyGroupName?.trim() || undefined,
    city: input.city?.trim() || undefined,
    contributionTypes: [input.contributionType],
    totalContributedAmount: Math.max(0, Number(input.amount || 0)),
    contributionCount: 1,
    lastContributedAt: new Date(),
  });
}
