import { useEffect, useState } from 'react';
import { collectorApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDateTime, formatNumber } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

export function CollectorHistoryPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await collectorApi.getTransactions();
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Collection History</h1>
        <p className="text-sm text-slate-500">Your submitted Cash & Digital Moi entries</p>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No collections yet" />
      ) : (
        <div className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-ivory-100 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Transaction ID</th>
                <th className="text-left px-4 py-3">Guest</th>
                <th className="text-left px-4 py-3">Method</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-right px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200 dark:divide-slate-800">
              {items.map((tx, idx) => (
                <tr key={String(tx.id || idx)}>
                  <td className="px-4 py-3 font-mono text-xs">{String(tx.transactionId || tx.id)}</td>
                  <td className="px-4 py-3 font-semibold">{String(tx.guestName || 'Guest')}</td>
                  <td className="px-4 py-3 text-slate-500">{String(tx.paymentMethod || 'Cash')}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(String(tx.createdAt || ''))}</td>
                  <td className="px-4 py-3 text-right font-bold">{formatCurrency(Number(tx.amount || 0))}</td>
                  <td className="px-4 py-3 text-right"><StatusBadge status={String(tx.status || 'completed')} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CollectorReportsPage() {
  const [report, setReport] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = (await collectorApi.getDailyReport()) as Record<string, number>;
      setReport(res || {});
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Daily Collection Report</h1>
        <p className="text-sm text-slate-500">Own collector summary for today</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Total Collected</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(report.totalAmount)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Cash Total</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(report.cashTotal)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Digital Total</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(report.digitalTotal)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Transactions</div>
          <div className="text-2xl font-bold mt-1">{formatNumber(report.transactionCount)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Guests Served</div>
          <div className="text-2xl font-bold mt-1">{formatNumber(report.guestsServed)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Pending</div>
          <div className="text-2xl font-bold mt-1">{formatNumber(report.pendingCount)}</div>
        </div>
      </div>
    </div>
  );
}
