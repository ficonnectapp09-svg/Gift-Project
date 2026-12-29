import { useCallback, useEffect, useState } from 'react';
import { Wallet, Clock, CheckCircle2, PauseCircle, Banknote, RotateCcw, ShieldAlert } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { LoadingSpinner, ErrorState } from '../../components/common/FeedbackStates';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';

export function EarningsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEarnings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await organizerApi.getEarnings();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEarnings();
  }, [loadEarnings]);

  if (loading) return <LoadingSpinner label="Loading earnings summary..." />;
  if (error) return <ErrorState message={error} onRetry={loadEarnings} />;

  const s = data?.summary || {};
  const cards = [
    { label: 'Current Payable Balance', value: formatCurrency(s.payableBalance), icon: Banknote, cls: 'bg-brand-50 text-brand-700 border-brand-200' },
    { label: 'Total Eligible Commission', value: formatCurrency(s.totalEligible), icon: Wallet, cls: 'bg-white text-slate-900 border-slate-200' },
    { label: 'Pending Commission', value: formatCurrency(s.pending), icon: Clock, cls: 'bg-white text-amber-700 border-slate-200' },
    { label: 'Approved Commission', value: formatCurrency(s.approved), icon: CheckCircle2, cls: 'bg-white text-emerald-700 border-slate-200' },
    { label: 'On Hold / Processing', value: formatCurrency(s.onHold), icon: PauseCircle, cls: 'bg-white text-indigo-700 border-slate-200' },
    { label: 'Paid Commission', value: formatCurrency(s.paid), icon: CheckCircle2, cls: 'bg-white text-emerald-800 border-slate-200' },
    { label: 'Reversed / Ineligible', value: formatCurrency(s.reversed), icon: RotateCcw, cls: 'bg-white text-rose-700 border-slate-200' },
  ];

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: 'Commission ID',
      render: (c) => <span className="font-mono text-xs font-semibold">{c.commissionCode}</span>,
    },
    {
      key: 'wedding',
      header: 'Wedding',
      render: (c) => (
        <div>
          <p className="font-medium text-slate-900 text-xs">{c.weddingId?.weddingCode || '—'}</p>
          <p className="text-[11px] text-slate-500">
            {c.weddingId ? `${c.weddingId.brideName} & ${c.weddingId.groomName}` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'rule',
      header: 'Commission Rule',
      render: (c) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{c.ruleSnapshot?.name || '—'}</p>
          <p className="text-slate-500">
            {c.ruleSnapshot?.calculationType === 'percentage'
              ? `${c.ruleSnapshot.percentageRate}%`
              : c.ruleSnapshot?.calculationType === 'fixed'
              ? formatCurrency(c.ruleSnapshot.fixedAmount)
              : `${c.ruleSnapshot?.percentageRate}% + ${formatCurrency(c.ruleSnapshot?.fixedAmount)}`}
          </p>
        </div>
      ),
    },
    {
      key: 'basis',
      header: 'Eligible Basis',
      render: (c) => <span className="text-xs">{formatCurrency(c.basisAmount)}</span>,
    },
    {
      key: 'amount',
      header: 'Calculated',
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
      header: 'Calculated On',
      render: (c) => <span className="text-xs">{formatDate(c.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 flex items-center gap-2.5 text-xs text-slate-700">
        <ShieldAlert className="w-4 h-4 text-brand-600 shrink-0" />
        <span>
          All commission amounts, rates, and eligibility statuses are dynamically calculated and governed by the centralized backend and Super Admin commission rules.
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-2xl border p-4 shadow-sm ${c.cls}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium opacity-80">{c.label}</span>
                <Icon className="w-4 h-4 opacity-75" />
              </div>
              <p className="text-xl font-bold mt-2">{c.value}</p>
            </div>
          );
        })}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-900 mb-3">Commission Breakdown</h3>
        <DataTable
          columns={columns}
          data={data?.breakdown || []}
          emptyTitle="No commission records yet"
          emptyDescription="Commissions will appear here once referred weddings meet backend eligibility rules."
        />
      </div>
    </div>
  );
}
