import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, Users, Wallet, X } from 'lucide-react';
import { userApi } from '../services/userApi';

export function UserHistoryModulePage() {
  const [data, setData] = useState<any>({ completed: [], upcoming: [], ongoing: [], all: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailModal, setDetailModal] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<'summary' | 'contributors' | 'transactions'>('summary');
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getMyEvents();
      setData(res || { completed: [], all: [] });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load event history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openDetail = async (id: string, tab: 'summary' | 'contributors' | 'transactions') => {
    setDetailTab(tab);
    setDetailLoading(true);
    try {
      const res = await userApi.getMyEventHistoryDetail(id);
      setDetailModal(res);
    } catch {
      // ignore
    } finally {
      setDetailLoading(false);
    }
  };

  const downloadReport = async (id: string, code: string, format: 'pdf' | 'xlsx') => {
    const blob = await userApi.exportEventReport(id, format);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `event-report-${code}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const completedEvents = Array.isArray(data?.completed) ? data.completed : [];
  const allOwned = Array.isArray(data?.all) ? data.all : [];
  const displayList = completedEvents.length > 0 ? completedEvents : allOwned;

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#17171C] dark:text-white">Lifetime Event History</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Permanent financial, gift, contributor, and settlement archive for events you have owned.
          </p>
        </div>
        <Link to="/contributions" className="px-4 py-2 rounded-xl border border-[#780B2C] text-[#780B2C] text-xs font-semibold">
          Outgoing Contributions &amp; Receipts
        </Link>
      </div>

      {error ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-6 space-y-2">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <button type="button" onClick={load} className="px-4 py-1.5 rounded-xl bg-[#780B2C] text-white text-xs font-semibold">
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="text-sm text-[#64748B] py-8">Loading event history...</p>
      ) : displayList.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-10 text-center space-y-2">
          <p className="text-sm text-[#64748B]">No historical owned events recorded yet.</p>
          <Link to="/events/register" className="inline-block text-xs font-semibold text-[#780B2C] underline">
            Register Your First Event
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {displayList.map((ev: any) => {
            const s = ev.summary || {};
            const title = ev.brideName && ev.groomName ? `${ev.brideName} & ${ev.groomName}` : ev.honoreeName || ev.eventName;
            return (
              <div key={ev._id} className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#780B2C]">{ev.weddingCode}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FAF1DC] text-[#9A6B11] text-[10px] font-bold uppercase">
                        {String(ev.familySide || 'host')} Family
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E2F3EB] text-[#075A46] text-[10px] font-bold uppercase">
                        {ev.status}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-[#17171C] dark:text-white mt-1">{title}</h2>
                    <p className="text-xs text-[#64748B]">
                      {ev.eventTypeCode?.toUpperCase() || 'EVENT'} • {new Date(ev.weddingDate).toLocaleDateString('en-IN')} • {ev.venue || '—'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openDetail(ev._id, 'summary')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold hover:bg-[#FAF9F6]"
                    >
                      <Eye className="w-3.5 h-3.5" /> Event Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openDetail(ev._id, 'contributors')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold hover:bg-[#FAF9F6]"
                    >
                      <Users className="w-3.5 h-3.5" /> Contributors
                    </button>
                    <button
                      type="button"
                      onClick={() => openDetail(ev._id, 'transactions')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-semibold hover:bg-[#FAF9F6]"
                    >
                      <Wallet className="w-3.5 h-3.5" /> Transactions
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadReport(ev._id, ev.weddingCode, 'pdf')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#780B2C] text-white text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF Report
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadReport(ev._id, ev.weddingCode, 'xlsx')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#075A46] text-white text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Excel
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-xs">
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Contributors</p>
                    <p className="font-bold text-[#17171C] dark:text-white mt-0.5">{s.contributorCount ?? 0}</p>
                  </div>
                  <div className="rounded-xl bg-[#E2F3EB] dark:bg-emerald-950/40 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Total Moi</p>
                    <p className="font-bold text-[#075A46] dark:text-emerald-300 mt-0.5">₹{Number(s.totalConfirmedMoi || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Online</p>
                    <p className="font-bold text-[#17171C] dark:text-white mt-0.5">₹{Number(s.digitalTotal || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Cash</p>
                    <p className="font-bold text-[#17171C] dark:text-white mt-0.5">₹{Number(s.cashTotal || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-[#F6E4E8] dark:bg-rose-950/40 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Products / Gold / Travel</p>
                    <p className="font-bold text-[#17171C] dark:text-white mt-0.5">{s.productCount || 0} / {s.goldCount || 0} / {s.travelCount || 0}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Platform Fee</p>
                    <p className="font-bold text-[#17171C] dark:text-white mt-0.5">₹{Number(s.platformCharges || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 p-3">
                    <p className="text-[#64748B] dark:text-slate-400">Refunds</p>
                    <p className="font-bold text-[#17171C] dark:text-white mt-0.5">₹{Number(s.refundTotal || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF1DC] p-3">
                    <p className="text-[#64748B]">Settlement</p>
                    <p className="font-bold text-[#9A6B11] mt-0.5">
                      ₹{Number(s.settlementAmount || 0).toLocaleString('en-IN')} ({String(s.settlementStatus || 'pending')})
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(detailModal || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {detailLoading ? 'Loading...' : `${detailModal?.wedding?.eventName} (${detailModal?.wedding?.weddingCode})`}
              </h3>
              <button type="button" onClick={() => setDetailModal(null)}><X className="w-4 h-4" /></button>
            </div>
            {detailModal && (
              <>
                <div className="flex gap-2">
                  {(['summary', 'contributors', 'transactions'] as const).map((tKey) => (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => setDetailTab(tKey)}
                      className={`px-3 py-1.5 rounded-xl font-semibold capitalize ${
                        detailTab === tKey ? 'bg-[#780B2C] text-white' : 'bg-[#FAF9F6] text-[#64748B]'
                      }`}
                    >
                      {tKey}
                    </button>
                  ))}
                </div>
                {detailTab === 'summary' && (
                  <div className="space-y-2">
                    <p><strong>Venue:</strong> {detailModal.wedding?.venue || '—'}</p>
                    <p><strong>Family Side:</strong> {String(detailModal.familySide || 'host').toUpperCase()}</p>
                    <p><strong>Invitations:</strong> {(detailModal.invitations || []).length} • <strong>Guests:</strong> {(detailModal.guests || []).length}</p>
                  </div>
                )}
                {detailTab === 'contributors' && (
                  <div className="divide-y divide-[#E8E7E4]">
                    {(detailModal.contributors || []).map((c: any) => (
                      <div key={c._id} className="py-2 flex justify-between">
                        <span className="font-semibold">{c.name || c.fullName}</span>
                        <span className="text-[#64748B]">{c.phone || '—'}</span>
                      </div>
                    ))}
                    {(detailModal.contributors || []).length === 0 && <p className="text-[#64748B]">No contributor records.</p>}
                  </div>
                )}
                {detailTab === 'transactions' && (
                  <div className="divide-y divide-[#E8E7E4]">
                    {(detailModal.moiTransactions || []).map((tx: any) => (
                      <div key={tx._id} className="py-2 flex justify-between">
                        <span>{tx.contributorName} ({tx.paymentMethod})</span>
                        <span className="font-bold">₹{Number(tx.amount || 0).toLocaleString('en-IN')} • {tx.transactionStatus}</span>
                      </div>
                    ))}
                    {(detailModal.moiTransactions || []).length === 0 && <p className="text-[#64748B]">No transactions recorded.</p>}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
