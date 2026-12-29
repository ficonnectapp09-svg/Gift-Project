import { PlatformFeeRule } from '../models/index.js';

export async function calculateSettlementPlatformFee(amount) {
  const rule = await PlatformFeeRule.findOne({
    isActive: true,
    applicableModule: { $in: ['settlement', 'all'] },
  })
    .sort({ createdAt: -1 })
    .lean();

  if (!rule) {
    return { feeAmount: 0, taxAmount: 0, netAmount: Math.round(amount * 100) / 100 };
  }

  let fee = 0;
  if (rule.feeType === 'percentage') {
    fee = (amount * rule.percentageRate) / 100;
  } else if (rule.feeType === 'fixed') {
    fee = rule.fixedFee;
  } else {
    fee = (amount * rule.percentageRate) / 100 + rule.fixedFee;
  }

  const tax = (fee * (rule.taxPercentage || 0)) / 100;
  const feeAmount = Math.round(fee * 100) / 100;
  const taxAmount = Math.round(tax * 100) / 100;
  const netAmount = Math.max(0, Math.round((amount - feeAmount - taxAmount) * 100) / 100);

  return { feeAmount, taxAmount, netAmount };
}
