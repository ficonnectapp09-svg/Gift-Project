import { useCallback, useEffect, useState } from 'react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDateTime, formatLabel } from '../../utils/formatters';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ErrorState } from '../../components/common/FeedbackStates';

export function PaymentHistoryPage() {
  const [result, setResult] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.listPayments({ page, limit: 10, status });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: 'Payment / Settlement Ref',
      render: (p) => (
        <div>
          <p className="font-mono text-xs font-semibold text-slate-900">{p.settlementCode}</p>
          <p className="text-[11px] text-slate-500">Req: {p.settlementRequestId?.requestCode || '—'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Net Payout',
      render: (p) => <span className="text-xs font-bold text-slate-900">{formatCurrency(p.netPayoutAmount)}</span>,
    },
    {
      key: 'method',
      header: 'Payment Method',
      render: (p) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{formatLabel(p.payoutMode)}</p>
          {p.bankAccountMasked && <p className="text-slate-500">{p.bankAccountMasked}</p>}
        </div>
      ),
    },
    {
      key: 'utr',
      header: 'Bank UTR / Provider Ref',
      render: (p) => <span className="font-mono text-xs text-slate-700">{p.bankUtrOrProviderPayoutId || 'Awaiting UTR'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <div>
          <StatusBadge status={p.payoutExecutionStatus} />
          {p.failureReason && <p className="text-[11px] text-rose-600 mt-1">{p.failureReason}</p>}
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Confirmed / Created',
      render: (p) => <span className="text-xs">{formatDateTime(p.bankConfirmedAt || p.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
        >
          <option value="all">All Payout Statuses</option>
          <option value="pending_bank_transfer">Pending Bank Transfer</option>
          <option value="processing_with_bank">Processing With Bank</option>
          <option value="bank_payout_confirmed">Bank Payout Confirmed</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadPayments} />
      ) : (
        <DataTable
          columns={columns}
          data={result.items}
          loading={loading}
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          onPageChange={setPage}
          emptyTitle="No payout records yet"
          emptyDescription="Confirmed bank payouts and settlement transfers will appear here."
        />
      )}
    </div>
  );
}
