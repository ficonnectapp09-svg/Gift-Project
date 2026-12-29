import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

export function GiftsGoldHoneymoonPage({ mode }: { mode: 'gifts' | 'gold' | 'honeymoon' }) {
  const { showToast } = useToast();
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [val, setVal] = useState('');
  const [extra, setExtra] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const title =
    mode === 'gold'
      ? 'Gold Gift Management'
      : mode === 'honeymoon'
        ? 'Honeymoon & Travel Sponsorship'
        : 'Gift Registry';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res =
        mode === 'gold'
          ? await familyApi.getGoldGifts()
          : mode === 'honeymoon'
            ? await familyApi.getHoneymoon()
            : await familyApi.getGifts();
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
  }, [mode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (mode === 'gold') {
        await familyApi.createGoldGift({ itemName: name, weight: Number(val) || 0, goldType: extra || '22K', donorName: notes });
      } else if (mode === 'honeymoon') {
        await familyApi.createHoneymoon({ destination: name, sponsorshipTarget: Number(val) || 50000, description: notes });
      } else {
        await familyApi.createGift({ name, estimatedValue: Number(val) || 1000, description: notes });
      }
      showToast('Entry saved', 'success');
      setModalOpen(false);
      setName('');
      setVal('');
      setExtra('');
      setNotes('');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-slate-500">Track sponsorships, donors & fulfillment status</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bride-600 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No entries yet" description="Add an entry to start tracking contributions." actionLabel="Add Entry" onAction={() => setModalOpen(true)} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => (
            <div key={String(item.id || item._id || idx)} className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold">{String(item.name || item.destination || item.fulfillmentNotes || 'Item')}</h3>
                <StatusBadge status={String(item.status || item.fulfillmentStatus || item.bookingStatus || 'open')} />
              </div>
              <p className="text-xs text-slate-500 mt-1">{String(item.description || item.fulfillmentNotes || '—')}</p>
              <div className="mt-4 pt-3 border-t border-ivory-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span>Raised: <strong>{formatCurrency(Number(item.contributionReceived ?? item.confirmedAmount ?? item.fundedAmount ?? 0))}</strong></span>
                <span>Target: <strong>{formatCurrency(Number(item.estimatedValue ?? item.targetAmount ?? 0))}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Add {title}</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input
                required
                placeholder={mode === 'honeymoon' ? 'Destination *' : 'Item Name *'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              {mode === 'gold' && (
                <input
                  placeholder="Gold Purity (e.g., 22K)"
                  value={extra}
                  onChange={(e) => setExtra(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
                />
              )}
              <input
                type="number"
                placeholder={mode === 'gold' ? 'Weight (grams)' : 'Target Amount (₹)'}
                value={val}
                onChange={(e) => setVal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder={mode === 'gold' ? 'Donor Name' : 'Description / Notes'}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <button type="submit" disabled={saving} className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold">
                {saving ? 'Saving...' : 'Save Entry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
