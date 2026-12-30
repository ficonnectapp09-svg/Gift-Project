import { useCallback, useEffect, useState } from 'react';
import { Landmark, Send, XCircle } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSpinner, ErrorState } from '../../components/common/FeedbackStates';

export function SettlementRequestsPage() {
  const { showToast } = useToast();
  const [balanceInfo, setBalanceInfo] = useState<any>(null);
  const [requests, setRequests] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bal, reqs] = await Promise.all([
        organizerApi.getSettlementBalance(),
        organizerApi.listSettlements({ page, limit: 10 }),
      ]);
      setBalanceInfo(bal);
      setRequests(reqs);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      showToast('Enter a valid positive amount', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await organizerApi.createSettlement({ requestedAmount: numeric, remarks });
      showToast('Settlement request submitted for Super Admin review', 'success');
      setAmount('');
      setRemarks('');
      void loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await organizerApi.cancelSettlement(id);
      showToast('Settlement request cancelled', 'info');
      void loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (loading && !balanceInfo) return <LoadingSpinner label="Loading settlement balance..." />;
  if (error && !balanceInfo) return <ErrorState message={error} onRetry={loadData} />;

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: 'Request ID',
      render: (s) => <span className="font-mono text-xs font-semibold text-slate-900">{s.requestCode}</span>,
    },
    {
      key: 'requested',
      header: 'Requested',
      render: (s) => <span className="text-xs font-semibold">{formatCurrency(s.requestedAmount)}</span>,
    },
    {
      key: 'deductions',
      header: 'Fee / Tax',
      render: (s) => (
        <span className="text-xs text-slate-500">
          {formatCurrency((s.platformFeeDeducted || 0) + (s.taxDeducted || 0))}
        </span>
      ),
    },
    {
      key: 'net',
      header: 'Net Payable',
      render: (s) => <span className="text-xs font-bold text-slate-900">{formatCurrency(s.netPayableAmount)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (
        <div>
          <StatusBadge status={s.status} />
          {s.rejectionReason && <p className="text-[11px] text-rose-600 mt-1">{s.rejectionReason}</p>}
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Requested At',
      render: (s) => <span className="text-xs">{formatDateTime(s.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (s) =>
        s.status === 'pending' ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              void handleCancel(s._id);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-medium"
          >
            <XCircle className="w-3.5 h-3.5" /> Cancel
          </button>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-brand-700">
            <Landmark className="w-5 h-5" />
            <h2 className="text-sm font-semibold">Available Payable Balance</h2>
          </div>
          <p className="text-3xl font-bold text-slate-900">{formatCurrency(balanceInfo?.availableBalance)}</p>
          <p className="text-xs text-slate-500">
            Approved & unsettled commissions: <strong>{balanceInfo?.eligibleCommissionCount ?? 0}</strong>
          </p>
          <p className="text-xs text-slate-500">
            Minimum payout requirement: <strong>{formatCurrency(balanceInfo?.minimumPayoutAmount)}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Submit Settlement Request</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Requested Amount (INR)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                max={balanceInfo?.availableBalance || undefined}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Remarks (Optional)</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Payout note..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-slate-500">
              Only approved commissions can be requested. Payouts are verified and processed by Super Admin Finance.
            </p>
            <button
              type="submit"
              disabled={submitting || (balanceInfo?.availableBalance ?? 0) <= 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-50 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : 'Request Settlement'}
            </button>
          </div>
        </form>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-3">Settlement Request History</h3>
        <DataTable
          columns={columns}
          data={requests.items}
          loading={loading}
          page={requests.page}
          totalPages={requests.totalPages}
          total={requests.total}
          onPageChange={setPage}
          emptyTitle="No settlement requests yet"
          emptyDescription="Submit a settlement request above when you have approved commission balance."
        />
      </div>
    </div>
  );
}
