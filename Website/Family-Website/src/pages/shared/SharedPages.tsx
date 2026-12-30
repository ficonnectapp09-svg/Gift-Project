import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { notificationsApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { getRoleDisplayLabel } from '../../constants/roles';
import { formatDateTime } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

export function NotificationsPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationsApi.list();
      const list = Array.isArray(res) ? res : ((res as { items?: Array<Record<string, unknown>> })?.items || []);
      setItems(list);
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notifications</h1>
        {items.length > 0 && (
          <button
            onClick={() => notificationsApi.markAllRead().then(load)}
            className="text-xs font-semibold text-bride-600 dark:text-gold-400 hover:underline"
          >
            Mark All Read
          </button>
        )}
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" />
      ) : (
        <div className="space-y-3">
          {items.map((n, idx) => (
            <div key={String(n.id || n._id || idx)} className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-4 flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-sm">{String(n.title || 'Notification')}</div>
                <div className="text-xs text-slate-500 mt-1">{String(n.message || n.body || '')}</div>
                <div className="text-[11px] text-slate-400 mt-1">{formatDateTime(String(n.createdAt || ''))}</div>
              </div>
              <StatusBadge status={n.isRead ? 'read' : 'unread'} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfilePage() {
  const { user, role } = useAuth();
  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">Account Profile</h1>
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 sm:p-6 space-y-3 text-sm">
        <div className="flex flex-wrap justify-between gap-2"><span className="text-slate-500">Name</span><strong className="min-w-0 break-words text-right">{user?.name || user?.fullName || '—'}</strong></div>
        <div className="flex flex-wrap justify-between gap-2"><span className="text-slate-500">Email</span><strong className="min-w-0 break-all text-right">{user?.email || '—'}</strong></div>
        <div className="flex flex-wrap justify-between gap-2"><span className="text-slate-500">Mobile</span><strong className="min-w-0 break-all text-right">{user?.phone || '—'}</strong></div>
        <div className="flex flex-wrap justify-between gap-2"><span className="text-slate-500">Role</span><strong className="min-w-0 text-right">{getRoleDisplayLabel(role)}</strong></div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { isDark, toggleDark } = useTheme();
  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-semibold text-sm">Appearance Theme</div>
          <div className="text-xs text-slate-500">Switch between Ivory Light and Velvet Dark modes</div>
        </div>
        <button
          onClick={toggleDark}
          className="px-4 py-2 rounded-xl bg-bride-600 text-white text-xs font-semibold shrink-0"
        >
          {isDark ? 'Switch to Light' : 'Switch to Dark'}
        </button>
      </div>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Help & Support</h1>
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 text-sm text-slate-600 dark:text-slate-300 space-y-2">
        <p><strong>Data Isolation:</strong> Bride Family and Groom Family records are strictly isolated by backend RBAC.</p>
        <p><strong>QR Moi Security:</strong> Every QR Moi card is cryptographically verified on the server before accepting collection entries.</p>
      </div>
    </div>
  );
}
