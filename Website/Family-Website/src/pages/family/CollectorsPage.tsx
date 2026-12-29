import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

interface CollectorItem {
  id: string;
  fullName: string;
  mobileNumber?: string;
  email?: string;
  totalCollected?: number;
  status?: string;
}

export function CollectorsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<CollectorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', mobileNumber: '', email: '', responsibility: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await familyApi.getCollectors();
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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await familyApi.createCollector(form);
      showToast('Collector added & assigned', 'success');
      setModalOpen(false);
      setForm({ fullName: '', mobileNumber: '', email: '', responsibility: '' });
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (c: CollectorItem) => {
    const next = c.status === 'active' ? 'suspended' : 'active';
    try {
      await familyApi.updateCollectorStatus(c.id, next);
      showToast(`Collector ${next}`, 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Moi Collectors</h1>
          <p className="text-sm text-slate-500">Onboard, assign, activate, or suspend family-side collectors</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bride-600 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Collector
        </button>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No collectors assigned"
          description="Add Moi collectors to scan QR cards at the wedding counter."
          actionLabel="Add Collector"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((c) => (
            <div key={c.id} className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">{c.fullName}</h3>
                  <p className="text-xs text-slate-500">{c.mobileNumber || '—'} • {c.email || ''}</p>
                </div>
                <StatusBadge status={c.status || 'active'} />
              </div>
              <div className="mt-4 pt-3 border-t border-ivory-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500">Collected: <strong>{formatCurrency(c.totalCollected)}</strong></span>
                <button
                  onClick={() => handleToggle(c)}
                  className="text-xs font-semibold text-bride-600 dark:text-gold-400 hover:underline"
                >
                  {c.status === 'active' ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Add Moi Collector</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3">
              <input
                required
                placeholder="Full Name *"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                required
                placeholder="Mobile Number *"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder="Counter / Responsibility"
                value={form.responsibility}
                onChange={(e) => setForm({ ...form, responsibility: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold"
              >
                {saving ? 'Saving...' : 'Create & Assign Collector'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
