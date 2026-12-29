import {
  BrideFamily,
  EventOwnerAssignment,
  GiftContribution,
  GoldGift,
  GroomFamily,
  HostFamily,
  MoiTransaction,
  TravelContribution,
  User,
  Wedding,
} from '../models/index.js';

export interface LedgerEntry {
  _id: string;
  sourceModule: 'moi_transaction' | 'gift_contribution' | 'travel_contribution' | 'gold_gift';
  transactionId: string;
  category: string;
  amount: number;
  isPhysicalGift: boolean;
  estimatedValue?: number;
  currency: string;
  paymentMethod: string;
  status: string;
  refundStatus?: string;
  familySide: string;
  familyId?: string;
  familyName?: string;
  counterpartyUserId?: string;
  counterpartyName?: string;
  event: Record<string, unknown> | null;
  transactedAt: Date;
  notes?: string;
  giftDetails?: string;
  goldWeightGrams?: number;
  claimStatus?: string;
}

export async function getOwnedEventContexts(userId: string) {
  const [assignments, brides, grooms, hosts] = await Promise.all([
    EventOwnerAssignment.find({ userId }).lean(),
    BrideFamily.find({ userId }).select('_id familyHeadName assignedWeddings').lean(),
    GroomFamily.find({ userId }).select('_id familyHeadName assignedWeddings').lean(),
    HostFamily.find({ userId }).select('_id familyHeadName assignedWeddings').lean(),
  ]);

  const contextMap = new Map<string, { weddingId: string; familySide: 'bride' | 'groom' | 'host'; familyId: string }>();
  for (const a of assignments) {
    contextMap.set(`${a.weddingId}:${a.familySide}`, {
      weddingId: String(a.weddingId),
      familySide: a.familySide,
      familyId: String(a.familyId),
    });
  }
  const addLegacy = (list: Array<{ _id: unknown; assignedWeddings?: unknown[] }>, side: 'bride' | 'groom' | 'host') => {
    for (const f of list) {
      for (const wid of f.assignedWeddings || []) {
        const key = `${wid}:${side}`;
        if (!contextMap.has(key)) {
          contextMap.set(key, { weddingId: String(wid), familySide: side, familyId: String(f._id) });
        }
      }
    }
  };
  addLegacy(brides, 'bride');
  addLegacy(grooms, 'groom');
  addLegacy(hosts, 'host');

  return Array.from(contextMap.values());
}

async function resolveFamilyNames(events: Array<Record<string, unknown> | null>) {
  const brideIds = new Set<string>();
  const groomIds = new Set<string>();
  const hostIds = new Set<string>();
  for (const w of events) {
    if (!w) continue;
    if (w.brideFamilyId) brideIds.add(String(w.brideFamilyId));
    if (w.groomFamilyId) groomIds.add(String(w.groomFamilyId));
    if (w.hostFamilyId) hostIds.add(String(w.hostFamilyId));
  }
  const [brides, grooms, hosts] = await Promise.all([
    brideIds.size ? BrideFamily.find({ _id: { $in: Array.from(brideIds) } }).select('familyHeadName userId').lean() : [],
    groomIds.size ? GroomFamily.find({ _id: { $in: Array.from(groomIds) } }).select('familyHeadName userId').lean() : [],
    hostIds.size ? HostFamily.find({ _id: { $in: Array.from(hostIds) } }).select('familyHeadName userId').lean() : [],
  ]);
  const map = new Map<string, { name: string; userId?: string }>();
  for (const f of brides) map.set(String(f._id), { name: f.familyHeadName, userId: f.userId ? String(f.userId) : undefined });
  for (const f of grooms) map.set(String(f._id), { name: f.familyHeadName, userId: f.userId ? String(f.userId) : undefined });
  for (const f of hosts) map.set(String(f._id), { name: f.familyHeadName, userId: f.userId ? String(f.userId) : undefined });
  return map;
}

const EVENT_POPULATE_FIELDS =
  'weddingCode eventTypeCode eventName eventStructure brideName groomName honoreeName weddingDate weddingTime venue brideFamilyId groomFamilyId hostFamilyId createdBy status';

export async function fetchVerifiedGiftsGiven(userId: string): Promise<LedgerEntry[]> {
  const [moiTxs, giftTxs, travelTxs, goldTxs] = await Promise.all([
    MoiTransaction.find({ contributorUserId: userId })
      .populate('weddingId', EVENT_POPULATE_FIELDS)
      .sort({ transactedAt: -1, createdAt: -1 })
      .lean(),
    GiftContribution.find({ contributorUserId: userId })
      .populate('weddingId', EVENT_POPULATE_FIELDS)
      .sort({ contributedAt: -1, createdAt: -1 })
      .lean(),
    TravelContribution.find({ contributorUserId: userId })
      .populate('weddingId', EVENT_POPULATE_FIELDS)
      .populate('travelGoalId', 'title destination')
      .sort({ contributedAt: -1, createdAt: -1 })
      .lean(),
    GoldGift.find({ contributorUserId: userId })
      .populate('weddingId', EVENT_POPULATE_FIELDS)
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const linkedMoiIds = new Set(goldTxs.map((g) => (g.moiTransactionId ? String(g.moiTransactionId) : '')).filter(Boolean));
  const events = [
    ...moiTxs.map((t) => t.weddingId as unknown as Record<string, unknown>),
    ...giftTxs.map((t) => t.weddingId as unknown as Record<string, unknown>),
    ...travelTxs.map((t) => t.weddingId as unknown as Record<string, unknown>),
    ...goldTxs.map((t) => t.weddingId as unknown as Record<string, unknown>),
  ];
  const famMap = await resolveFamilyNames(events);

  const resolveSideFamily = (w: Record<string, unknown> | null, side: string) => {
    if (!w) return { familyId: undefined, familyName: undefined, ownerUserId: undefined };
    const fid = side === 'groom' ? w.groomFamilyId : side === 'host' ? w.hostFamilyId : w.brideFamilyId;
    const idStr = fid ? String(fid) : undefined;
    const info = idStr ? famMap.get(idStr) : undefined;
    return {
      familyId: idStr,
      familyName: info?.name,
      ownerUserId: info?.userId || (w.createdBy ? String(w.createdBy) : undefined),
    };
  };

  const items: LedgerEntry[] = [];

  for (const tx of moiTxs) {
    if (linkedMoiIds.has(String(tx._id))) continue; // prevent double-counting gold_gift + moi_transaction
    const w = (tx.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveSideFamily(w, tx.familySide);
    items.push({
      _id: String(tx._id),
      sourceModule: 'moi_transaction',
      transactionId: tx.transactionId,
      category: 'money_moi',
      amount: tx.amount,
      isPhysicalGift: false,
      currency: tx.currency || 'INR',
      paymentMethod: tx.paymentMethod,
      status: tx.transactionStatus,
      refundStatus: tx.refundStatus,
      familySide: tx.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      counterpartyUserId: fam.ownerUserId,
      counterpartyName: fam.familyName,
      event: w,
      transactedAt: tx.transactedAt || tx.createdAt,
      notes: tx.notes,
      claimStatus: tx.claimStatus,
    });
  }

  for (const gc of giftTxs) {
    const w = (gc.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveSideFamily(w, gc.familySide);
    items.push({
      _id: String(gc._id),
      sourceModule: 'gift_contribution',
      transactionId: gc.contributionCode,
      category: 'product_gift',
      amount: gc.amount,
      isPhysicalGift: false,
      currency: 'INR',
      paymentMethod: gc.paymentMethod,
      status: gc.status,
      refundStatus: gc.refundStatus,
      familySide: gc.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      counterpartyUserId: fam.ownerUserId,
      counterpartyName: fam.familyName,
      event: w,
      transactedAt: gc.contributedAt || gc.createdAt,
      notes: gc.message,
      claimStatus: gc.claimStatus,
    });
  }

  for (const tc of travelTxs) {
    const w = (tc.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveSideFamily(w, tc.familySide);
    const goal = tc.travelGoalId as unknown as { title?: string; destination?: string } | null;
    items.push({
      _id: String(tc._id),
      sourceModule: 'travel_contribution',
      transactionId: tc.contributionCode,
      category: 'travel_gift',
      amount: tc.amount,
      isPhysicalGift: false,
      currency: 'INR',
      paymentMethod: tc.paymentMethod,
      status: tc.status,
      refundStatus: tc.refundStatus,
      familySide: tc.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      counterpartyUserId: fam.ownerUserId,
      counterpartyName: fam.familyName,
      event: w,
      transactedAt: tc.contributedAt || tc.createdAt,
      notes: tc.message,
      giftDetails: goal?.title ? `${goal.title}${goal.destination ? ` (${goal.destination})` : ''}` : undefined,
      claimStatus: tc.claimStatus,
    });
  }

  for (const gg of goldTxs) {
    const w = (gg.weddingId as unknown as Record<string, unknown>) || null;
    const fam = resolveSideFamily(w, gg.familySide);
    const isPhysical = gg.giftMode === 'physical';
    items.push({
      _id: String(gg._id),
      sourceModule: 'gold_gift',
      transactionId: gg.giftCode,
      category: 'gold_gift',
      amount: isPhysical ? 0 : gg.contributionAmount || 0,
      isPhysicalGift: isPhysical,
      estimatedValue: isPhysical ? gg.contributionAmount || 0 : undefined,
      currency: 'INR',
      paymentMethod: isPhysical ? 'physical_handover' : 'qr_payment',
      status: gg.status === 'delivered' || gg.status === 'paid' || gg.status === 'purchased' ? 'completed' : gg.status,
      familySide: gg.familySide,
      familyId: fam.familyId,
      familyName: fam.familyName,
      counterpartyUserId: fam.ownerUserId,
      counterpartyName: fam.familyName,
      event: w,
      transactedAt: gg.createdAt,
      notes: gg.notes,
      giftDetails: `${gg.itemName} (${gg.metalType}, ${gg.purity}${gg.estimatedWeightGrams ? `, ${gg.estimatedWeightGrams}g` : ''})`,
      goldWeightGrams: gg.estimatedWeightGrams,
      claimStatus: gg.claimStatus,
    });
  }

  items.sort((a, b) => new Date(b.transactedAt).getTime() - new Date(a.transactedAt).getTime());
  return items;
}

export async function fetchGiftsReceived(userId: string): Promise<LedgerEntry[]> {
  const contexts = await getOwnedEventContexts(userId);
  if (contexts.length === 0) return [];

  const pairFilter = {
    $or: contexts.map((c) => ({ weddingId: c.weddingId, familySide: c.familySide })),
  };

  const [moiTxs, giftTxs, travelTxs, goldTxs] = await Promise.all([
    MoiTransaction.find(pairFilter).populate('weddingId', EVENT_POPULATE_FIELDS).sort({ transactedAt: -1 }).lean(),
    GiftContribution.find(pairFilter).populate('weddingId', EVENT_POPULATE_FIELDS).sort({ contributedAt: -1 }).lean(),
    TravelContribution.find(pairFilter).populate('weddingId', EVENT_POPULATE_FIELDS).sort({ contributedAt: -1 }).lean(),
    GoldGift.find(pairFilter).populate('weddingId', EVENT_POPULATE_FIELDS).sort({ createdAt: -1 }).lean(),
  ]);

  const linkedMoiIds = new Set(goldTxs.map((g) => (g.moiTransactionId ? String(g.moiTransactionId) : '')).filter(Boolean));
  const items: LedgerEntry[] = [];

  for (const tx of moiTxs) {
    if (linkedMoiIds.has(String(tx._id))) continue;
    items.push({
      _id: String(tx._id),
      sourceModule: 'moi_transaction',
      transactionId: tx.transactionId,
      category: 'money_moi',
      amount: tx.amount,
      isPhysicalGift: false,
      currency: tx.currency || 'INR',
      paymentMethod: tx.paymentMethod,
      status: tx.transactionStatus,
      refundStatus: tx.refundStatus,
      familySide: tx.familySide,
      counterpartyUserId: tx.contributorUserId ? String(tx.contributorUserId) : undefined,
      counterpartyName: tx.contributorName,
      event: (tx.weddingId as unknown as Record<string, unknown>) || null,
      transactedAt: tx.transactedAt || tx.createdAt,
      notes: tx.notes,
      claimStatus: tx.claimStatus,
    });
  }

  for (const gc of giftTxs) {
    items.push({
      _id: String(gc._id),
      sourceModule: 'gift_contribution',
      transactionId: gc.contributionCode,
      category: 'product_gift',
      amount: gc.amount,
      isPhysicalGift: false,
      currency: 'INR',
      paymentMethod: gc.paymentMethod,
      status: gc.status,
      refundStatus: gc.refundStatus,
      familySide: gc.familySide,
      counterpartyUserId: gc.contributorUserId ? String(gc.contributorUserId) : undefined,
      counterpartyName: gc.contributorName,
      event: (gc.weddingId as unknown as Record<string, unknown>) || null,
      transactedAt: gc.contributedAt || gc.createdAt,
      notes: gc.message,
      claimStatus: gc.claimStatus,
    });
  }

  for (const tc of travelTxs) {
    items.push({
      _id: String(tc._id),
      sourceModule: 'travel_contribution',
      transactionId: tc.contributionCode,
      category: 'travel_gift',
      amount: tc.amount,
      isPhysicalGift: false,
      currency: 'INR',
      paymentMethod: tc.paymentMethod,
      status: tc.status,
      refundStatus: tc.refundStatus,
      familySide: tc.familySide,
      counterpartyUserId: tc.contributorUserId ? String(tc.contributorUserId) : undefined,
      counterpartyName: tc.contributorName,
      event: (tc.weddingId as unknown as Record<string, unknown>) || null,
      transactedAt: tc.contributedAt || tc.createdAt,
      notes: tc.message,
      claimStatus: tc.claimStatus,
    });
  }

  for (const gg of goldTxs) {
    const isPhysical = gg.giftMode === 'physical';
    items.push({
      _id: String(gg._id),
      sourceModule: 'gold_gift',
      transactionId: gg.giftCode,
      category: 'gold_gift',
      amount: isPhysical ? 0 : gg.contributionAmount || 0,
      isPhysicalGift: isPhysical,
      estimatedValue: isPhysical ? gg.contributionAmount || 0 : undefined,
      currency: 'INR',
      paymentMethod: isPhysical ? 'physical_handover' : 'qr_payment',
      status: gg.status === 'delivered' || gg.status === 'paid' || gg.status === 'purchased' ? 'completed' : gg.status,
      familySide: gg.familySide,
      counterpartyUserId: gg.contributorUserId ? String(gg.contributorUserId) : undefined,
      counterpartyName: gg.donorName,
      event: (gg.weddingId as unknown as Record<string, unknown>) || null,
      transactedAt: gg.createdAt,
      notes: gg.notes,
      giftDetails: `${gg.itemName} (${gg.metalType}, ${gg.purity}${gg.estimatedWeightGrams ? `, ${gg.estimatedWeightGrams}g` : ''})`,
      goldWeightGrams: gg.estimatedWeightGrams,
      claimStatus: gg.claimStatus,
    });
  }

  items.sort((a, b) => new Date(b.transactedAt).getTime() - new Date(a.transactedAt).getTime());
  return items;
}

export async function computePreviousGiftRelationshipForInvitation(
  viewerUserId: string,
  invitingWedding: Record<string, unknown>,
  invitingFamilyUserId?: string,
  invitingFamilyName?: string
) {
  const ownerUserIds = new Set<string>();
  if (invitingFamilyUserId) ownerUserIds.add(invitingFamilyUserId);
  if (invitingWedding.createdBy) ownerUserIds.add(String(invitingWedding.createdBy));
  if (ownerUserIds.size === 0) return null;

  const receivedByViewer = await fetchGiftsReceived(viewerUserId);
  const matching = receivedByViewer.filter(
    (entry) =>
      entry.counterpartyUserId &&
      ownerUserIds.has(entry.counterpartyUserId) &&
      (entry.status === 'completed' || entry.status === 'paid') &&
      entry.refundStatus !== 'refunded'
  );

  if (matching.length === 0) return null;

  const totalConfirmedMonetary = matching.reduce((sum, m) => sum + (m.isPhysicalGift ? 0 : m.amount), 0);
  const invitingUser = await User.findById(Array.from(ownerUserIds)[0]).select('name').lean();

  return {
    previousContributorName: invitingUser?.name || matching[0].counterpartyName || 'Invited Host',
    previousContributingFamilyName: invitingFamilyName || null,
    totalConfirmedMonetary,
    contributionCount: matching.length,
    contributions: matching.map((m) => {
      const ev = m.event as { eventName?: string; brideName?: string; groomName?: string; honoreeName?: string; weddingDate?: unknown } | null;
      const evTitle = ev?.brideName && ev?.groomName ? `${ev.brideName} & ${ev.groomName}` : ev?.honoreeName || ev?.eventName || 'Event';
      return {
        transactionId: m.transactionId,
        eventName: evTitle,
        eventDate: ev?.weddingDate || m.transactedAt,
        amount: m.amount,
        category: m.category,
        isPhysicalGift: m.isPhysicalGift,
        giftDetails: m.giftDetails,
        transactedAt: m.transactedAt,
      };
    }),
  };
}
