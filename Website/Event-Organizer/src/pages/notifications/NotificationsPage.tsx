import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/formatters';
import { LoadingSpinner, ErrorState, EmptyState } from '../../components/common/FeedbackStates';
import { StatusBadge } from '../../components/common/StatusBadge';

export function NotificationsPage() {
  const { showToast } = useToast();
  const [result, setResult] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isReadFilter, setIsReadFilter] = useState('all');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, unknown> = { page: 1, limit: 25 };
      if (isReadFilter !== 'all') params.isRead = isReadFilter;
      const data = await organizerApi.listNotifications(params);
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isReadFilter]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    try {
      await organizerApi.markNotificationRead(id);
      void loadNotifications();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await organizerApi.markAllNotificationsRead();
      showToast('All notifications marked as read', 'success');
      void loadNotifications();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading notifications..." />;
  if (error) return <ErrorState message={error} onRetry={loadNotifications} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={isReadFilter}
          onChange={(e) => setIsReadFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
        >
          <option value="all">All Notifications</option>
          <option value="false">Unread Only</option>
          <option value="true">Read Only</option>
        </select>
        <button
          onClick={() => void markAllRead()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
        >
          <CheckCheck className="w-4 h-4 text-brand-600" />
          Mark All Read
        </button>
      </div>

      {result.items.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You will receive updates here for referrals, wedding approvals, commissions, and settlements."
        />
      ) : (
        <div className="space-y-3">
          {result.items.map((n: any) => (
            <div
              key={n._id}
              className={`rounded-2xl border p-4 shadow-sm flex items-start justify-between gap-4 ${
                n.isRead ? 'bg-white border-slate-200' : 'bg-brand-50/50 border-brand-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${n.isRead ? 'bg-slate-100 text-slate-500' : 'bg-brand-100 text-brand-700'}`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-slate-900">{n.title}</h4>
                    <StatusBadge status={n.deliveryStatus} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {n.channel?.toUpperCase()} • {formatDateTime(n.createdAt)}
                  </p>
                </div>
              </div>
              {!n.isRead && (
                <button
                  onClick={() => void markRead(n._id)}
                  className="px-3 py-1 rounded-lg bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
