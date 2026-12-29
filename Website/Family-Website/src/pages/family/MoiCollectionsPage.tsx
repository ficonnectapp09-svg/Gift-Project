import { useEffect, useState } from 'react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

interface TxItem {
  id: string;
  transactionId?: string;
  guestName?: string;
  collectorName?: string;
  paymentMethod?: string;
  amount?: number;
  status?: string;
  createdAt?: string;
}

export function MoiCollectionsPage() {
  const [items, setItems] = useState<TxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [method, setMethod] = useState('all');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await familyApi.getMoiTransactions(method === 'all' ? {} : { paymentMethod: method });
      setItems(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Moi Collections</h1>
          <p className="text-sm text-slate-500">Audited Cash, UPI, and QR Moi transactions</p>
        </div>
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
        >
          <option value="all">All Methods</option>
          <option value="cash">Cash Moi</option>
          <option value="upi">UPI / Digital</option>
          <option value="qr_card">QR Card</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState title="No Moi collections yet" description="Confirmed Moi transactions will appear here." />
      ) : (
        <div className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-ivory-100 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Transaction ID</th>
                <th className="text-left px-4 py-3">Guest</th>
                <th className="text-left px-4 py-3">Collector</th>
                <th className="text-left px-4 py-3">Method</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-right px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200 dark:divide-slate-800">
              {items.map((tx) => (
                <tr key={tx.id}>
                  <td className="px-4 py-3 font-mono text-xs">{tx.transactionId || tx.id}</td>
                  <td className="px-4 py-3 font-semibold">{tx.guestName || 'Guest'}</td>
                  <td className="px-4 py-3 text-slate-500">{tx.collectorName || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{tx.paymentMethod || 'Cash'}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(tx.createdAt)}</td>
                  <td className="px-4 py-3 text-right font-bold">{formatCurrency(tx.amount)}</td>
                  <td className="px-4 py-3 text-right"><StatusBadge status={tx.status || 'completed'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
