import {
  BrideFamily,
  CollectionAssignment,
  CollectionExecutive,
  FinancialLedgerEntry,
  GiftContribution,
  GiftRegistry,
  GroomFamily,
  Guest,
  InvitationDispatch,
  MoiCard,
  MoiTransaction,
  Organizer,
  OrganizerCommission,
  RefundRequest,
  SettlementRecord,
  TravelContribution,
  TravelGoal,
  Wedding,
} from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { buildDateRangeFilter } from '../validators/common.validator.js';
import { buildExcelBuffer, buildPdfBuffer, stringifyCsv } from '../utils/exportHelpers.js';

export type ReportType =
  | 'weddings'
  | 'families'
  | 'organizers'
  | 'guests'
  | 'moi_cards'
  | 'moi_collections'
  | 'gifts'
  | 'travel'
  | 'invitations'
  | 'collection_executives'
  | 'platform_revenue'
  | 'commissions'
  | 'settlements'
  | 'refunds';

export async function generateReportDataset(
  reportType: ReportType,
  query: { startDate?: string; endDate?: string; status?: string; familySide?: string }
): Promise<{
  title: string;
  headers: string[];
  rows: (string | number | boolean)[][];
}> {
  const dateRange = buildDateRangeFilter(query.startDate, query.endDate);

  switch (reportType) {
    case 'weddings': {
      const filter: Record<string, unknown> = { isArchived: false, ...dateRange };
      if (query.status && query.status !== 'all') filter.status = query.status;
      const items = await Wedding.find(filter).sort({ weddingDate: -1 }).lean();
      return {
        title: 'Weddings Report',
        headers: ['Wedding Code', 'Bride', 'Groom', 'Wedding Date', 'Venue', 'District', 'State', 'Status'],
        rows: items.map((w) => [
          w.weddingCode,
          w.brideName || w.honoreeName || '',
          w.groomName || '',
          w.weddingDate.toISOString().slice(0, 10),
          w.venue,
          w.district,
          w.state,
          w.status,
        ]),
      };
    }

    case 'families': {
      const [brides, grooms] = await Promise.all([
        BrideFamily.find(dateRange).lean(),
        GroomFamily.find(dateRange).lean(),
      ]);
      const combined = [...brides, ...grooms].filter(
        (f) => !query.familySide || query.familySide === 'both' || f.familySide === query.familySide
      );
      return {
        title: 'Bride & Groom Families Report',
        headers: ['Family Code', 'Side', 'Family Head', 'Contact Person', 'Phone', 'Email', 'Approval', 'Account'],
        rows: combined.map((f) => [
          f.familyCode,
          f.familySide,
          f.familyHeadName,
          f.contactPersonName,
          f.phone,
          f.email,
          f.approvalStatus,
          f.accountStatus,
        ]),
      };
    }

    case 'organizers': {
      const items = await Organizer.find(dateRange).lean();
      return {
        title: 'Organizers Report',
        headers: ['Code', 'Full Name', 'Company', 'Phone', 'Referral Code', 'Approval', 'KYC', 'Active'],
        rows: items.map((o) => [
          o.organizerCode,
          o.fullName,
          o.companyName ?? '',
          o.phone,
          o.referralCode,
          o.approvalStatus,
          o.kycVerified ? 'Yes' : 'No',
          o.isActive ? 'Yes' : 'No',
        ]),
      };
    }

    case 'guests': {
      const filter: Record<string, unknown> = { isArchived: false, ...dateRange };
      if (query.familySide && query.familySide !== 'both') filter.familySide = query.familySide;
      const items = await Guest.find(filter).populate('weddingId', 'weddingCode').lean();
      return {
        title: 'Guests Report',
        headers: ['Guest Code', 'Name', 'Phone', 'Side', 'Wedding', 'Invitation', 'RSVP', 'Attended'],
        rows: items.map((g) => [
          g.guestCode,
          g.fullName,
          g.phone || '',
          g.familySide,
          (g.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          g.invitationStatus,
          g.rsvpStatus,
          g.attended ? 'Yes' : 'No',
        ]),
      };
    }

    case 'moi_cards': {
      const filter: Record<string, unknown> = { ...dateRange };
      if (query.familySide && query.familySide !== 'both') filter.familySide = query.familySide;
      const items = await MoiCard.find(filter).populate('weddingId', 'weddingCode').lean();
      return {
        title: 'Moi Cards Report',
        headers: ['Card ID', 'Serial', 'Side', 'Wedding', 'Color', 'Status', 'Scan Count'],
        rows: items.map((c) => [
          c.cardId,
          c.serialNumber,
          c.familySide,
          (c.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          c.cardColorHex,
          c.status,
          c.scanCount,
        ]),
      };
    }

    case 'moi_collections': {
      const filter: Record<string, unknown> = { ...buildDateRangeFilter(query.startDate, query.endDate, 'transactedAt') };
      if (query.familySide && query.familySide !== 'both') filter.familySide = query.familySide;
      if (query.status && query.status !== 'all') filter.transactionStatus = query.status;
      const items = await MoiTransaction.find(filter).populate('weddingId', 'weddingCode').lean();
      return {
        title: 'Moi Collections Report',
        headers: ['Transaction ID', 'Wedding', 'Side', 'Contributor', 'Category', 'Method', 'Amount', 'Status', 'Settlement'],
        rows: items.map((t) => [
          t.transactionId,
          (t.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          t.familySide,
          t.contributorName,
          t.category,
          t.paymentMethod,
          t.amount,
          t.transactionStatus,
          t.settlementStatus,
        ]),
      };
    }

    case 'gifts': {
      const items = await GiftRegistry.find(dateRange)
        .populate('weddingId', 'weddingCode')
        .populate('productId', 'name')
        .lean();
      const contribCount = await GiftContribution.countDocuments(dateRange);
      return {
        title: `Gift Registry Report (${contribCount} total contributions)`,
        headers: ['Registry Code', 'Wedding', 'Side', 'Product', 'Target Amount', 'Confirmed Amount', 'Status'],
        rows: items.map((r) => [
          r.registryCode,
          (r.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          r.familySide,
          (r.productId as unknown as { name?: string } | null)?.name ?? '',
          r.targetAmount,
          r.confirmedAmount,
          r.fulfillmentStatus,
        ]),
      };
    }

    case 'travel': {
      const items = await TravelGoal.find(dateRange).populate('weddingId', 'weddingCode').lean();
      const confirmedContributions = await TravelContribution.countDocuments({ isConfirmed: true, ...dateRange });
      return {
        title: `Travel Sponsorship Report (${confirmedContributions} confirmed contributions)`,
        headers: ['Goal Code', 'Wedding', 'Title', 'Type', 'Destination', 'Target', 'Confirmed Eligible', 'Remaining', 'Status'],
        rows: items.map((g) => [
          g.goalCode,
          (g.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          g.title,
          g.travelType,
          g.destination,
          g.targetAmount,
          g.confirmedEligibleAmount,
          Math.max(0, g.targetAmount - g.confirmedEligibleAmount),
          g.bookingStatus,
        ]),
      };
    }

    case 'invitations': {
      const items = await InvitationDispatch.find(dateRange).populate('weddingId', 'weddingCode').lean();
      return {
        title: 'Invitations & Dispatches Report',
        headers: ['Dispatch Code', 'Wedding', 'Side', 'Recipient', 'Type', 'Channel', 'Courier/AWB', 'Status'],
        rows: items.map((d) => [
          d.dispatchCode,
          (d.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          d.familySide,
          d.recipientName,
          d.dispatchType,
          d.channel,
          [d.courierName, d.awbTrackingNumber].filter(Boolean).join(' / '),
          d.deliveryStatus,
        ]),
      };
    }

    case 'collection_executives': {
      const [execs, assignments] = await Promise.all([
        CollectionExecutive.find({}).lean(),
        CollectionAssignment.find(dateRange).lean(),
      ]);
      return {
        title: `Collection Executives Report (${assignments.length} assignments)`,
        headers: ['Executive Code', 'Full Name', 'Phone', 'Status', 'Verified', 'Cash Collected', 'Cash Acknowledged'],
        rows: execs.map((e) => [
          e.executiveCode,
          e.fullName,
          e.phone,
          e.status,
          e.isVerified ? 'Yes' : 'No',
          e.totalCashCollected,
          e.totalCashAcknowledged,
        ]),
      };
    }

    case 'platform_revenue': {
      const entries = await FinancialLedgerEntry.find({
        accountType: 'platform_revenue',
        ...buildDateRangeFilter(query.startDate, query.endDate, 'postedAt'),
      })
        .sort({ postedAt: -1 })
        .lean();
      return {
        title: 'Platform Revenue Ledger Report',
        headers: ['Entry Code', 'Type', 'Category', 'Amount', 'Reference Model', 'Description', 'Posted At'],
        rows: entries.map((e) => [
          e.entryCode,
          e.entryType,
          e.category,
          e.amount,
          e.referenceModel,
          e.description,
          e.postedAt.toISOString(),
        ]),
      };
    }

    case 'commissions': {
      const items = await OrganizerCommission.find(dateRange)
        .populate('organizerId', 'organizerCode fullName')
        .populate('weddingId', 'weddingCode')
        .lean();
      return {
        title: 'Organizer Commissions Report',
        headers: ['Commission Code', 'Organizer', 'Wedding', 'Basis Amount', 'Calculated Commission', 'Eligibility', 'Settlement'],
        rows: items.map((c) => [
          c.commissionCode,
          (c.organizerId as unknown as { fullName?: string } | null)?.fullName ?? '',
          (c.weddingId as unknown as { weddingCode?: string } | null)?.weddingCode ?? '',
          c.basisAmount,
          c.calculatedAmount,
          c.eligibilityStatus,
          c.settlementStatus,
        ]),
      };
    }

    case 'settlements': {
      const items = await SettlementRecord.find(dateRange).lean();
      return {
        title: 'Settlements & Bank Payouts Report',
        headers: ['Settlement Code', 'Beneficiary Type', 'Gross', 'Fee', 'Tax', 'Net Payout', 'Mode', 'UTR / Payout ID', 'Bank Status'],
        rows: items.map((s) => [
          s.settlementCode,
          s.beneficiaryType,
          s.grossAmount,
          s.feeAmount,
          s.taxAmount,
          s.netPayoutAmount,
          s.payoutMode,
          s.bankUtrOrProviderPayoutId ?? '',
          s.payoutExecutionStatus,
        ]),
      };
    }

    case 'refunds': {
      const items = await RefundRequest.find(dateRange).lean();
      return {
        title: 'Refunds Report',
        headers: ['Refund Code', 'Source Module', 'Amount', 'Reason', 'Status', 'Provider Refund ID', 'Created At'],
        rows: items.map((r) => [
          r.refundCode,
          r.sourceModule,
          r.refundAmount,
          r.reason,
          r.status,
          r.providerRefundId ?? '',
          r.createdAt.toISOString().slice(0, 10),
        ]),
      };
    }

    default:
      throw new AppError(400, `Unsupported report type: ${String(reportType)}`, 'INVALID_REPORT_TYPE');
  }
}

export async function exportReportFile(
  reportType: ReportType,
  format: 'csv' | 'xlsx' | 'pdf',
  query: { startDate?: string; endDate?: string; status?: string; familySide?: string }
) {
  const dataset = await generateReportDataset(reportType, query);
  if (format === 'csv') {
    return {
      contentType: 'text/csv; charset=utf-8',
      filename: `${reportType}-report.csv`,
      data: Buffer.from(stringifyCsv(dataset.headers, dataset.rows), 'utf8'),
    };
  }
  if (format === 'xlsx') {
    return {
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `${reportType}-report.xlsx`,
      data: await buildExcelBuffer(dataset.title, dataset.headers, dataset.rows),
    };
  }
  return {
    contentType: 'application/pdf',
    filename: `${reportType}-report.pdf`,
    data: await buildPdfBuffer(dataset.title, dataset.headers, dataset.rows),
  };
}
