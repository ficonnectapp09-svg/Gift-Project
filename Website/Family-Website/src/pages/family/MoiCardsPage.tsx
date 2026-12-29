import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Plus, Printer, ShieldAlert, X } from 'lucide-react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

interface MoiCardItem {
  id: string;
  serialNumber?: string;
  cardCode?: string;
  templateName?: string;
  designColor?: string;
  qrToken?: string;
  assignedGuestName?: string;
  status?: string;
}

export function MoiCardsPage() {
  const { showToast } = useToast();
  const [cards, setCards] = useState<MoiCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [batchForm, setBatchForm] = useState({ cardType: 'digital', designColor: '#7A1330', quantity: 10 });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await familyApi.getMoiCards(statusFilter === 'all' ? {} : { status: statusFilter });
      setCards(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await familyApi.generateMoiCardBatch(batchForm);
      showToast(`Generated ${batchForm.quantity} QR Moi cards`, 'success');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBlock = async (card: MoiCardItem) => {
    const next = card.status === 'inactive' || card.status === 'blocked' ? 'active' : 'blocked';
    try {
      await familyApi.updateMoiCardStatus(card.id, next);
      showToast(`Card updated to ${next}`, 'success');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Moi Card Management (QR)</h1>
          <p className="text-sm text-slate-500">Generate, preview, print, and control physical & digital Moi cards</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold"
          >
            <Printer className="w-4 h-4" /> Print Sheet
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bride-600 text-white text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Generate Cards
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'active', 'assigned', 'unassigned', 'blocked'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              statusFilter === st
                ? 'bg-bride-600 text-white border-bride-600'
                : 'bg-white dark:bg-slate-900 border-ivory-300 dark:border-slate-700'
            }`}
          >
            {st.toUpperCase()}
          </button>
        ))}
      </div>

      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : cards.length === 0 ? (
        <EmptyState
          title="No Moi cards found"
          description="Generate Physical or Digital QR Moi cards for your family guests."
          actionLabel="Generate Cards"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-gold-400/50 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="text-[11px] font-bold uppercase text-slate-400">
                    {c.templateName || 'Digital QR'}
                  </div>
                  <div className="text-base font-bold">#{c.serialNumber || c.cardCode}</div>
                </div>
                <StatusBadge status={c.status} />
              </div>

              <div className="bg-white p-3 rounded-xl border border-ivory-200 self-center my-2">
                <QRCodeSVG value={c.qrToken || c.serialNumber || c.id} size={120} />
              </div>

              <div className="mt-3 pt-3 border-t border-ivory-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 truncate">
                  {c.assignedGuestName ? `Guest: ${c.assignedGuestName}` : 'Unassigned'}
                </span>
                <button
                  onClick={() => handleToggleBlock(c)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {c.status === 'inactive' || c.status === 'blocked' ? 'Activate' : 'Block'}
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
              <h2 className="text-lg font-bold">Bulk Generate Moi Cards</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Card Type</label>
                <select
                  value={batchForm.cardType}
                  onChange={(e) => setBatchForm({ ...batchForm, cardType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
                >
                  <option value="digital">Digital QR Card</option>
                  <option value="physical">Physical QR Card</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Card Colour</label>
                <select
                  value={batchForm.designColor}
                  onChange={(e) => setBatchForm({ ...batchForm, designColor: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
                >
                  <option value="#7A1330">Royal Burgundy</option>
                  <option value="#0E5A3E">Emerald Green</option>
                  <option value="#C89B3C">Champagne Gold</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Quantity (1 - 500)</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={batchForm.quantity}
                  onChange={(e) => setBatchForm({ ...batchForm, quantity: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold"
              >
                {saving ? 'Generating...' : 'Generate Cards'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
