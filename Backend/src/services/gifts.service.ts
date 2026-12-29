import { Request } from 'express';
import {
  GiftCategory,
  GiftContribution,
  GiftProduct,
  GiftRegistry,
  Vendor,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateCode } from '../utils/codeGenerator.js';
import { escapeRegex, paginateQuery } from '../utils/pagination.js';
import { assertFamilySideMatch } from '../middleware/familyIsolation.js';
import { recordAuditLog } from './audit.service.js';
import { postFinancialLedgerEntry } from './finance.helper.js';

export async function listGiftCategories() {
  return GiftCategory.find({}).sort({ displayOrder: 1, name: 1 }).lean();
}

export async function createGiftCategory(data: { name: string; description?: string; iconName?: string }, req: Request) {
  const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const category = await GiftCategory.create({ ...data, slug });
  await recordAuditLog({ req, action: 'GIFT_CATEGORY_CREATED', module: 'gifts', recordId: String(category._id), newValues: data });
  return category;
}

export async function listVendors(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.vendorType && query.vendorType !== 'all') filter.vendorType = String(query.vendorType);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ businessName: rx }, { contactName: rx }, { vendorCode: rx }, { email: rx }];
  }
  return paginateQuery(Vendor, filter, { page: Number(query.page), limit: Number(query.limit) });
}

export async function createVendor(data: Record<string, unknown>, req: Request) {
  const vendor = await Vendor.create({ ...data, vendorCode: generateCode('VND') });
  await recordAuditLog({ req, action: 'VENDOR_CREATED', module: 'gifts', recordId: String(vendor._id), newValues: { vendorCode: vendor.vendorCode } });
  return vendor;
}

export async function listGiftProducts(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.categoryId) filter.categoryId = String(query.categoryId);
  if (query.vendorId) filter.vendorId = String(query.vendorId);
  if (query.search) {
    const rx = new RegExp(escapeRegex(String(query.search)), 'i');
    filter.$or = [{ name: rx }, { sku: rx }];
  }
  return paginateQuery(GiftProduct, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'categoryId', select: 'name slug' },
    { path: 'vendorId', select: 'businessName vendorCode' },
  ]);
}

export async function createGiftProduct(data: Record<string, unknown>, req: Request) {
  const product = await GiftProduct.create({ ...data, sku: data.sku || generateCode('SKU') });
  await recordAuditLog({ req, action: 'GIFT_PRODUCT_CREATED', module: 'gifts', recordId: String(product._id), newValues: { sku: product.sku, price: product.price } });
  return product;
}

export async function listGiftRegistries(query: Record<string, unknown>, req: Request) {
  const filter: Record<string, unknown> = {};
  if (req.user?.familySideScope) filter.familySide = req.user.familySideScope;
  else if (query.familySide && query.familySide !== 'both') filter.familySide = String(query.familySide);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  if (query.fulfillmentStatus && query.fulfillmentStatus !== 'all') filter.fulfillmentStatus = String(query.fulfillmentStatus);

  return paginateQuery(GiftRegistry, filter, { page: Number(query.page), limit: Number(query.limit) }, [
    { path: 'weddingId', select: 'weddingCode brideName groomName' },
    { path: 'productId', select: 'name sku price allowPartialSponsorship minPartialAmount' },
    { path: 'vendorId', select: 'businessName vendorCode' },
    { path: 'categoryId', select: 'name slug' },
  ]);
}

export async function createGiftRegistry(data: Record<string, unknown>, req: Request) {
  const side = data.familySide as 'bride' | 'groom';
  assertFamilySideMatch(side, side, req.user?.familySideScope);

  const [wedding, product] = await Promise.all([
    Wedding.findById(data.weddingId).lean(),
    GiftProduct.findById(data.productId).lean(),
  ]);
  if (!wedding || wedding.isArchived) throw new AppError(404, 'Wedding not found', 'WEDDING_NOT_FOUND');
  if (!product || !product.isAvailable) throw new AppError(404, 'Gift product unavailable', 'PRODUCT_UNAVAILABLE');

  const qty = Number(data.requestedQuantity || 1);
  const targetAmount = Number(data.targetAmount || product.price * qty);

  const registry = await GiftRegistry.create({
    ...data,
    registryCode: generateCode('GFT'),
    vendorId: product.vendorId,
    categoryId: product.categoryId,
    requestedQuantity: qty,
    targetAmount,
    sponsorshipType: product.allowPartialSponsorship ? (data.sponsorshipType || 'partial') : 'full',
  });

  await recordAuditLog({ req, action: 'GIFT_REGISTRY_CREATED', module: 'gifts', recordId: String(registry._id), newValues: { registryCode: registry.registryCode, targetAmount } });
  return registry;
}

export async function recalculateGiftRegistryTotal(registryId: string) {
  const registry = await GiftRegistry.findById(registryId);
  if (!registry) throw new AppError(404, 'Gift registry item not found', 'NOT_FOUND');

  const agg = await GiftContribution.aggregate([
    {
      $match: {
        registryId: registry._id,
        status: 'completed',
        isEligible: true,
        refundStatus: { $ne: 'refunded' },
      },
    },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const confirmedAmount = agg[0]?.total ?? 0;
  registry.confirmedAmount = confirmedAmount;

  if (!['ordered', 'shipped', 'delivered', 'cancelled'].includes(registry.fulfillmentStatus)) {
    if (confirmedAmount >= registry.targetAmount) {
      registry.fulfillmentStatus = 'fully_funded';
    } else if (confirmedAmount > 0) {
      registry.fulfillmentStatus = 'partially_funded';
    } else {
      registry.fulfillmentStatus = 'open';
    }
  }
  await registry.save();
  return registry;
}

export async function addGiftContribution(
  registryId: string,
  data: Record<string, unknown>,
  req: Request
) {
  const registry = await GiftRegistry.findById(registryId);
  if (!registry || !registry.isActive) throw new AppError(404, 'Gift registry item not found', 'NOT_FOUND');
  assertFamilySideMatch(registry.familySide, undefined, req.user?.familySideScope);

  const amount = Number(data.amount);
  const remaining = Math.max(0, registry.targetAmount - registry.confirmedAmount);
  if (remaining <= 0) {
    throw new AppError(409, 'This gift registry item is already fully funded', 'GIFT_ALREADY_FUNDED');
  }
  if (registry.sponsorshipType === 'full' && amount < registry.targetAmount) {
    throw new AppError(400, 'This gift item requires full sponsorship', 'FULL_SPONSORSHIP_REQUIRED');
  }
  if (amount > remaining) {
    throw new AppError(400, `Contribution exceeds remaining gift sponsorship amount (${remaining})`, 'EXCEEDS_REMAINING_AMOUNT');
  }

  const contrib = await GiftContribution.create({
    ...data,
    contributionCode: generateCode('GFC'),
    registryId: registry._id,
    weddingId: registry.weddingId,
    familySide: registry.familySide,
    sponsorshipMode: amount >= remaining ? 'full' : 'partial',
    status: (data.status as string) || 'completed',
  });

  if (contrib.status === 'completed') {
    await postFinancialLedgerEntry({
      weddingId: registry.weddingId,
      familySide: registry.familySide,
      accountType: 'vendor_payable',
      entityId: registry.vendorId,
      entryType: 'credit',
      category: 'gift_contribution',
      amount: contrib.amount,
      referenceModel: 'GiftContribution',
      referenceId: contrib._id,
      description: `Gift sponsorship contribution (${contrib.contributionCode})`,
      createdBy: req.user?.id,
    });
  }

  const updatedRegistry = await recalculateGiftRegistryTotal(registryId);

  await recordAuditLog({
    req,
    action: 'GIFT_CONTRIBUTION_RECORDED',
    module: 'gifts',
    recordId: String(contrib._id),
    newValues: { contributionCode: contrib.contributionCode, amount: contrib.amount },
  });

  return { contribution: contrib, registry: updatedRegistry };
}

export async function updateGiftFulfillment(
  registryId: string,
  input: { fulfillmentStatus: string; fulfillmentNotes?: string },
  req: Request
) {
  const registry = await GiftRegistry.findById(registryId);
  if (!registry) throw new AppError(404, 'Gift registry item not found', 'NOT_FOUND');

  const prev = registry.fulfillmentStatus;
  registry.fulfillmentStatus = input.fulfillmentStatus as typeof registry.fulfillmentStatus;
  if (input.fulfillmentNotes) registry.fulfillmentNotes = input.fulfillmentNotes;
  if (input.fulfillmentStatus === 'delivered') registry.deliveredAt = new Date();
  await registry.save();

  await recordAuditLog({
    req,
    action: 'GIFT_FULFILLMENT_UPDATED',
    module: 'gifts',
    recordId: registryId,
    previousValues: { fulfillmentStatus: prev },
    newValues: { fulfillmentStatus: registry.fulfillmentStatus },
    reason: input.fulfillmentNotes,
  });

  return registry;
}

export async function listGiftContributions(query: Record<string, unknown>) {
  const filter: Record<string, unknown> = {};
  if (query.registryId) filter.registryId = String(query.registryId);
  if (query.weddingId) filter.weddingId = String(query.weddingId);
  return paginateQuery(GiftContribution, filter, { page: Number(query.page), limit: Number(query.limit), sortBy: 'contributedAt', sortOrder: 'desc', allowedSortFields: ['contributedAt', 'amount'] });
}
