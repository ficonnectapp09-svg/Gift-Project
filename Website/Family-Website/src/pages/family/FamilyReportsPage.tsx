import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { ErrorState, LoadingSkeleton } from '../../components/StateViews';

export function FamilyReportsPage() {
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = (await familyApi.getReports()) as { summary?: Record<string, number> };
      setSummary(res?.summary || {});
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const chartData = [
    { name: 'Cash Moi', value: summary.cashMoi || 0 },
    { name: 'Digital Moi', value: summary.digitalMoi || 0 },
    { name: 'Total Moi', value: summary.totalMoiCollected || 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Family Reports & Analytics</h1>
        <p className="text-sm text-slate-500">Real-time backend-verified wedding & Moi metrics</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Total Guests</div>
          <div className="text-2xl font-bold mt-1">{formatNumber(summary.totalGuests)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Total Moi Collected</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(summary.totalMoiCollected)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Cash Moi</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(summary.cashMoi)}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500">Digital Moi</div>
          <div className="text-2xl font-bold mt-1">{formatCurrency(summary.digitalMoi)}</div>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-sm">
        <h2 className="text-base font-bold mb-4">Cash vs Digital Moi Summary</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9DDD0" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="value" fill="#C89B3C" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
