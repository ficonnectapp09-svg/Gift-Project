import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, CreditCard, QrCode, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { collectorApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { getRoleDisplayLabel } from '../../constants/roles';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

interface CollectorDash {
  assignedWedding?: { brideName?: string; groomName?: string; weddingDate?: string; venue?: string };
  stats?: {
    todayCollection?: number;
    overallCollection?: number;
    cashCollection?: number;
    digitalCollection?: number;
    successfulTransactions?: number;
    pendingTransactions?: number;
  };
  recentCollections?: Array<{
    id: string;
    guestName?: string;
    cardCode?: string;
    amount?: number;
    paymentMethod?: string;
    status?: string;
    createdAt?: string;
  }>;
}

export function CollectorDashboardPage() {
  const { role } = useAuth();
  const { familySide } = useTheme();
  const [data, setData] = useState<CollectorDash | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await collectorApi.getDashboard();
      setData(res as CollectorDash);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingSkeleton rows={4} />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;

  const wedding = data?.assignedWedding || {};
  const stats = data?.stats || {};
  const recent = data?.recentCollections || [];
  const heroBg =
    familySide === 'groom'
      ? 'from-groom-800 via-groom-700 to-groom-600'
      : 'from-bride-800 via-bride-700 to-bride-600';

  return (
    <div className="space-y-6">
      <div className={`rounded-3xl bg-gradient-to-r ${heroBg} text-white p-6 lg:p-8 shadow-lg border border-gold-400/40 flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gold-100">
            {getRoleDisplayLabel(role)}
          </span>
          <h1 className="text-2xl lg:text-3xl font-bold mt-1">
            Today&apos;s Collection: {formatCurrency(stats.todayCollection)}
          </h1>
          <p className="text-xs text-white/85 mt-2 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gold-400" />
            {wedding.brideName || 'Bride'} & {wedding.groomName || 'Groom'} • {formatDate(wedding.weddingDate)}
          </p>
        </div>
        <Link
          to="/collector/scan"
          className="inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-gold-500 hover:bg-gold-600 text-white font-bold text-sm shadow-lg transition"
        >
          <QrCode className="w-5 h-5" />
          Scan Moi Card
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="flex justify-between text-xs text-slate-500"><span>Overall Collection</span><Wallet className="w-4 h-4 text-gold-500" /></div>
          <div className="text-2xl font-bold mt-2">{formatCurrency(stats.overallCollection)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="flex justify-between text-xs text-slate-500"><span>Cash Collection</span><Wallet className="w-4 h-4 text-emerald-600" /></div>
          <div className="text-2xl font-bold mt-2">{formatCurrency(stats.cashCollection)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="flex justify-between text-xs text-slate-500"><span>Digital Collection</span><CreditCard className="w-4 h-4 text-sky-600" /></div>
          <div className="text-2xl font-bold mt-2">{formatCurrency(stats.digitalCollection)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="flex justify-between text-xs text-slate-500"><span>Transactions</span><CheckCircle2 className="w-4 h-4 text-bride-600" /></div>
          <div className="text-2xl font-bold mt-2">{formatNumber(stats.successfulTransactions)}</div>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold">Recent Collections</h2>
          <Link to="/collector/history" className="text-xs font-semibold text-bride-600 dark:text-gold-400 hover:underline">
            View All
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState title="No collections yet" description="Click Scan Moi Card to verify a guest card and record Moi." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-ivory-200 dark:border-slate-800">
                  <th className="pb-2">Guest</th>
                  <th className="pb-2">Method</th>
                  <th className="pb-2">Time</th>
                  <th className="pb-2 text-right">Amount</th>
                  <th className="pb-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200 dark:divide-slate-800">
                {recent.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-3 font-medium">{tx.guestName || 'Guest'}</td>
                    <td className="py-3 text-xs text-slate-500">{tx.paymentMethod || 'Cash'}</td>
                    <td className="py-3 text-xs text-slate-500">{formatDateTime(tx.createdAt)}</td>
                    <td className="py-3 text-right font-bold">{formatCurrency(tx.amount)}</td>
                    <td className="py-3 text-right"><StatusBadge status={tx.status || 'completed'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
