import {
  FinancialLedgerEntry,
  PlatformFeeRule,
} from '../models/index.js';
import { generateCode } from '../utils/codeGenerator.js';
import { Types } from 'mongoose';

export async function calculatePlatformFee(
  grossAmount: number,
  module: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' | 'settlement'
): Promise<{ feeAmount: number; taxAmount: number; netAmount: number; appliedRuleId?: Types.ObjectId }> {
  const now = new Date();
  const rule =
    (await PlatformFeeRule.findOne({
      isActive: true,
      applicableModule: { $in: [module, 'all'] },
      effectiveFrom: { $lte: now },
      $or: [{ effectiveTo: null }, { effectiveTo: { $gte: now } }],
    })
      .sort({ applicableModule: -1, createdAt: -1 })
      .lean()) ?? null;

  if (!rule) {
    return { feeAmount: 0, taxAmount: 0, netAmount: grossAmount };
  }

  let rawFee = 0;
  if (rule.feeType === 'percentage') {
    rawFee = (grossAmount * rule.percentageRate) / 100;
  } else if (rule.feeType === 'fixed') {
    rawFee = rule.fixedFee;
  } else {
    rawFee = (grossAmount * rule.percentageRate) / 100 + rule.fixedFee;
  }

  if (typeof rule.minFee === 'number') {
    rawFee = Math.max(rawFee, rule.minFee);
  }
  if (typeof rule.maxFee === 'number') {
    rawFee = Math.min(rawFee, rule.maxFee);
  }

  const feeAmount = Math.round(rawFee * 100) / 100;
  const taxAmount = Math.round(((feeAmount * rule.taxPercentage) / 100) * 100) / 100;
  const netAmount = Math.max(0, Math.round((grossAmount - feeAmount - taxAmount) * 100) / 100);

  return {
    feeAmount,
    taxAmount,
    netAmount,
    appliedRuleId: rule._id,
  };
}

export async function postFinancialLedgerEntry(params: {
  weddingId?: string | Types.ObjectId;
  familySide?: 'bride' | 'groom' | 'host' | null;
  accountType:
    | 'platform_revenue'
    | 'family_payable'
    | 'organizer_payable'
    | 'vendor_payable'
    | 'escrow_clearing'
    | 'refund_liability';
  entityId?: string | Types.ObjectId;
  entryType: 'credit' | 'debit';
  category:
    | 'moi_collection'
    | 'platform_fee'
    | 'tax'
    | 'organizer_commission'
    | 'gift_contribution'
    | 'travel_contribution'
    | 'settlement_payout'
    | 'refund'
    | 'reversal_adjustment';
  amount: number;
  referenceModel: string;
  referenceId: string | Types.ObjectId;
  description: string;
  isSettledInBank?: boolean;
  createdBy?: string | Types.ObjectId;
}) {
  if (params.amount <= 0) {
    return null;
  }
  return FinancialLedgerEntry.create({
    entryCode: generateCode('LDG'),
    weddingId: params.weddingId,
    familySide: params.familySide ?? null,
    accountType: params.accountType,
    entityId: params.entityId,
    entryType: params.entryType,
    category: params.category,
    amount: Math.round(params.amount * 100) / 100,
    currency: 'INR',
    referenceModel: params.referenceModel,
    referenceId: params.referenceId,
    description: params.description,
    isSettledInBank: Boolean(params.isSettledInBank),
    createdBy: params.createdBy,
    postedAt: new Date(),
  });
}
