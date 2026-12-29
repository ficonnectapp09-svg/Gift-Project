import { useCallback, useEffect, useState } from 'react';
import { Bell, Shield, LogOut } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/formatters';
import { LoadingSpinner, ErrorState } from '../../components/common/FeedbackStates';

export function SettingsPage() {
  const { showToast } = useToast();
  const { logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastLoginAt, setLastLoginAt] = useState<string | null>(null);
  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    smsNotifications: true,
    inAppNotifications: true,
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.getSettings();
      setPrefs(data.preferences);
      setLastLoginAt(data.lastLoginAt || null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSavePrefs = async () => {
    try {
      await organizerApi.updateSettings(prefs);
      showToast('Notification preferences saved', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading settings..." />;
  if (error) return <ErrorState message={error} onRetry={loadSettings} />;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-brand-600" />
          <h2 className="text-base font-semibold text-slate-900">Notification Preferences</h2>
        </div>
        <div className="space-y-3">
          {[
            { key: 'inAppNotifications', label: 'In-App Notifications (Referrals, Weddings, Commissions, Settlements)' },
            { key: 'emailNotifications', label: 'Email Notifications' },
            { key: 'smsNotifications', label: 'SMS Alerts' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
              <span className="text-sm text-slate-700">{item.label}</span>
              <input
                type="checkbox"
                checked={prefs[item.key as keyof typeof prefs]}
                onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                className="w-4 h-4 accent-brand-600"
              />
            </label>
          ))}
        </div>
        <div className="flex justify-end">
          <button
            onClick={() => void handleSavePrefs()}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
          >
            Save Preferences
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-brand-600" />
          <h2 className="text-base font-semibold text-slate-900">Session & Security</h2>
        </div>
        <p className="text-xs text-slate-600">
          Last authenticated login: <strong>{formatDateTime(lastLoginAt)}</strong>
        </p>
        <button
          onClick={() => void logout(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
        >
          <LogOut className="w-4 h-4" />
          Logout From All Devices
        </button>
      </div>
    </div>
  );
}
