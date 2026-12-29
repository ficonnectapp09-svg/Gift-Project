import { useCallback, useEffect, useState } from 'react';
import { Search, Download } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ErrorState } from '../../components/common/FeedbackStates';
import { DateRangePicker } from '../../components/common/DateTimePickers';

export function CommissionHistoryPage() {
  const { showToast } = useToast();
  const [result, setResult] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [eligibilityStatus, setEligibilityStatus] = useState('all');
  const [settlementStatus, setSettlementStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<any>(null);

  const loadCommissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.listCommissions({
        page,
        limit: 10,
        eligibilityStatus,
        settlementStatus,
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, eligibilityStatus, settlementStatus, startDate, endDate, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadCommissions();
    }, 250);
    return () => clearTimeout(t);
  }, [loadCommissions]);

  const handleExport = async () => {
    try {
      const blob = await organizerApi.exportCommissionsCsv({ eligibilityStatus, settlementStatus });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'organizer-commissions.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const openDetail = async (id: string) => {
    try {
      const data = await organizerApi.getCommissionDetail(id);
      setDetail(data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: 'Commission ID',
      render: (c) => <span className="font-mono text-xs font-semibold text-slate-900">{c.commissionCode}</span>,
    },
    {
      key: 'wedding',
      header: 'Wedding',
      render: (c) => <span className="text-xs">{c.weddingId?.weddingCode || '—'}</span>,
    },
    {
      key: 'rule',
      header: 'Basis & Rule',
      render: (c) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{c.ruleSnapshot?.name}</p>
          <p className="text-slate-500">Gross: {formatCurrency(c.basisAmount)}</p>
        </div>
      ),
    },
    {
      key: 'net',
      header: 'Net Commission',
      render: (c) => <span className="text-xs font-bold text-slate-900">{formatCurrency(c.calculatedAmount)}</span>,
    },
    {
      key: 'eligibility',
      header: 'Eligibility',
      render: (c) => <StatusBadge status={c.eligibilityStatus} />,
    },
    {
      key: 'settlement',
      header: 'Settlement',
      render: (c) => <StatusBadge status={c.settlementStatus} />,
    },
    {
      key: 'date',
      header: 'Date',
      render: (c) => <span className="text-xs">{formatDate(c.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search commission code or rule..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs w-56"
            />
          </div>
          <select
            value={eligibilityStatus}
            onChange={(e) => {
              setEligibilityStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          >
            <option value="all">All Eligibility</option>
            <option value="pending">Pending</option>
            <option value="eligible">Eligible</option>
            <option value="approved">Approved</option>
            <option value="ineligible">Ineligible</option>
          </select>
          <select
            value={settlementStatus}
            onChange={(e) => {
              setSettlementStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          >
            <option value="all">All Settlement</option>
            <option value="unsettled">Unsettled</option>
            <option value="requested">Requested</option>
            <option value="processing">Processing</option>
            <option value="settled">Settled</option>
          </select>
          <DateRangePicker startDate={startDate} endDate={endDate} onChangeStart={setStartDate} onChangeEnd={setEndDate} />
        </div>

        <button
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadCommissions} />
      ) : (
        <DataTable
          columns={columns}
          data={result.items}
          loading={loading}
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          onPageChange={setPage}
          onRowClick={(c) => void openDetail(c._id)}
          emptyTitle="No commission history found"
          emptyDescription="Commission records matching your filters will appear here."
        />
      )}

      <Modal open={Boolean(detail)} title="Commission Calculation Audit" onClose={() => setDetail(null)}>
        {detail && (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-sm text-slate-900">{detail.commissionCode}</span>
              <StatusBadge status={detail.eligibilityStatus} />
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p><strong>Rule Applied:</strong> {detail.ruleSnapshot?.name}</p>
              <p><strong>Calculation Type:</strong> {detail.ruleSnapshot?.calculationType}</p>
              <p><strong>Gross Eligible Amount:</strong> {formatCurrency(detail.basisAmount)}</p>
              <p><strong>Calculated Commission:</strong> {formatCurrency(detail.calculatedAmount)}</p>
              <p><strong>Settlement Status:</strong> {detail.settlementStatus}</p>
              <p><strong>Created At:</strong> {formatDateTime(detail.createdAt)}</p>
            </div>
            {detail.settlementRecordId && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                <p className="font-semibold text-emerald-900">Payout Reference: {detail.settlementRecordId.settlementCode}</p>
                <p className="text-emerald-800">UTR / Provider Ref: {detail.settlementRecordId.bankUtrOrProviderPayoutId || 'Pending'}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
