import { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, HeartHandshake, Receipt, X } from 'lucide-react';
import { userApi } from '../services/userApi';
import { DatePickerField } from '../components/DateTimePickers';

type GiftsTab = 'received' | 'given' | 'relationships';

export function UserGiftsModulePage({ defaultTab = 'received' }: { defaultTab?: GiftsTab }) {
  const [tab, setTab] = useState<GiftsTab>(defaultTab);
  const [receivedData, setReceivedData] = useState<any>({ items: [], summary: {} });
  const [givenData, setGivenData] = useState<any>({ items: [], summary: {} });
  const [relData, setRelData] = useState<any[]>([]);
  const [eventsList, setEventsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptModal, setReceiptModal] = useState<any>(null);

  const [eventId, setEventId] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (eventId) params.eventId = eventId;
      if (search.trim()) params.search = search.trim();
      if (category) params.category = category;
      if (status) params.status = status;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const [rRes, gRes, relRes, myEvRes] = await Promise.all([
        userApi.getGiftsReceived(params),
        userApi.getContributions(params),
        userApi.getPersonRelationships(),
        userApi.getMyEvents().catch(() => ({ all: [] })),
      ]);
      setReceivedData(rRes || { items: [], summary: {} });
      setGivenData(gRes || { items: [], summary: {} });
      setRelData(Array.isArray(relRes) ? relRes : []);
      setEventsList(Array.isArray(myEvRes?.all) ? myEvRes.all : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load gift records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [eventId, category, status, startDate, endDate]);

  const activeItems = tab === 'received' ? receivedData?.items || [] : givenData?.items || [];
  const activeSummary = tab === 'received' ? receivedData?.summary || {} : givenData?.summary || {};

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#17171C] dark:text-white">Gifts</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Track lifetime gifts received across owned events, outgoing gifts given, and verified person-wise gift relationships.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-[#E8E7E4] dark:border-slate-800">
          <button
            type="button"
            onClick={() => setTab('received')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'received' ? 'bg-[#780B2C] text-white' : 'text-[#64748B]'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" /> Gifts Received
          </button>
          <button
            type="button"
            onClick={() => setTab('given')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'given' ? 'bg-[#780B2C] text-white' : 'text-[#64748B]'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" /> Gifts Given
          </button>
          <button
            type="button"
            onClick={() => setTab('relationships')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold ${
              tab === 'relationships' ? 'bg-[#780B2C] text-white' : 'text-[#64748B]'
            }`}
          >
            <HeartHandshake className="w-3.5 h-3.5" /> Person Relationships
          </button>
        </div>
      </div>

      {/* Filters */}
      {tab !== 'relationships' && (
        <div className="bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 rounded-2xl p-4 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search person or tx ID..."
            className="px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
          />
          <select
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
          >
            <option value="">All Events</option>
            {eventsList.map((ev: any) => (
              <option key={ev._id} value={ev._id}>
                {ev.eventName || ev.weddingCode}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
          >
            <option value="">All Categories</option>
            <option value="cash">Money / Cash Moi</option>
            <option value="digital">Digital Moi</option>
            <option value="gift">Product Gift</option>
            <option value="gold">Gold Gift</option>
            <option value="travel">Travel Gift</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
          >
            <option value="">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <DatePickerField label="From" value={startDate} onChange={setStartDate} />
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <DatePickerField label="To" value={endDate} onChange={setEndDate} />
            </div>
            <button
              type="button"
              onClick={load}
              className="px-3 py-2 rounded-xl bg-[#780B2C] text-white text-xs font-semibold h-[38px]"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {error ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-6 space-y-2">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <button type="button" onClick={load} className="px-4 py-1.5 rounded-xl bg-[#780B2C] text-white text-xs font-semibold">
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="text-sm text-[#64748B] py-8">Loading gift records...</p>
      ) : tab === 'relationships' ? (
        relData.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-10 text-center text-sm text-[#64748B]">
            No verified person-wise gift relationships yet.
          </div>
        ) : (
          <div className="space-y-3">
            {relData
              .filter((r) => !search.trim() || String(r.personName || '').toLowerCase().includes(search.trim().toLowerCase()))
              .map((rel: any) => (
                <div key={rel.personUserId} className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#17171C] dark:text-white">{rel.personName}</h3>
                    <p className="text-xs text-[#64748B]">
                      {rel.givenCount || 0} given • {rel.receivedCount || 0} received across verified events
                    </p>
                  </div>
                  <div className="flex gap-3 text-xs font-bold">
                    <span className="px-3 py-1.5 rounded-xl bg-[#F6E4E8] text-[#780B2C]">
                      Given: ₹{Number(rel.totalGivenMonetary || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-[#E2F3EB] text-[#075A46]">
                      Received: ₹{Number(rel.totalReceivedMonetary || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        )
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#E2F3EB] border border-[#E8E7E4] p-4">
              <p className="text-xs text-[#64748B]">Confirmed Monetary</p>
              <p className="text-xl font-bold text-[#17171C]">
                ₹{Number(activeSummary.netConfirmedMonetary || 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6E4E8] border border-[#E8E7E4] p-4">
              <p className="text-xs text-[#64748B]">Confirmed Transactions</p>
              <p className="text-xl font-bold text-[#17171C]">{activeSummary.confirmedCount || 0}</p>
            </div>
            <div className="rounded-2xl bg-[#FAF1DC] border border-[#E8E7E4] p-4">
              <p className="text-xs text-[#64748B]">Non-Monetary / Physical Gifts</p>
              <p className="text-xl font-bold text-[#17171C]">{activeSummary.physicalGiftCount || 0}</p>
            </div>
          </div>

          {activeItems.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-10 text-center text-sm text-[#64748B]">
              No {tab === 'received' ? 'gifts received' : 'gifts given'} found for the selected filters.
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8E7E4] text-[#64748B]">
                    <th className="p-3">{tab === 'received' ? 'Contributor' : 'Receiver / Family'}</th>
                    <th className="p-3">Event &amp; Date</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Amount / Details</th>
                    <th className="p-3">Method &amp; Ref</th>
                    <th className="p-3">Status</th>
                    {tab === 'given' && <th className="p-3 text-right">Receipt</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E7E4]">
                  {activeItems.map((item: any) => (
                    <tr key={item._id}>
                      <td className="p-3 font-semibold">
                        <div>{item.counterpartyName || 'Member'}</div>
                        <div className="text-[11px] font-normal text-[#64748B]">{item.familyName || item.familySide}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium">{item.event?.eventName || 'Celebration'}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {item.event?.weddingDate ? new Date(item.event.weddingDate).toLocaleDateString('en-IN') : '—'}
                        </div>
                      </td>
                      <td className="p-3 uppercase font-bold text-[#780B2C]">{item.category}</td>
                      <td className="p-3 font-bold">
                        {item.isPhysicalGift
                          ? item.giftDetails || `${item.goldWeightGrams || ''}g Gift`
                          : `₹${Number(item.amount || 0).toLocaleString('en-IN')}`}
                      </td>
                      <td className="p-3 text-[#64748B]">
                        <div>{item.paymentMethod}</div>
                        <div className="text-[10px] font-mono">{item.transactionId}</div>
                      </td>
                      <td className="p-3 uppercase font-semibold">{item.refundStatus === 'refunded' ? 'refunded' : item.status}</td>
                      {tab === 'given' && (
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => userApi.getReceipt(item._id).then(setReceiptModal).catch(() => {})}
                            className="inline-flex items-center gap-1 text-[#780B2C] font-semibold hover:underline"
                          >
                            <Receipt className="w-3.5 h-3.5" /> Receipt
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Digital Gift Receipt</h3>
              <button type="button" onClick={() => setReceiptModal(null)}><X className="w-4 h-4" /></button>
            </div>
            <p><strong>Receipt No:</strong> {receiptModal.receiptNumber}</p>
            <p><strong>Transaction ID:</strong> {receiptModal.transactionId}</p>
            <p><strong>Amount:</strong> ₹{Number(receiptModal.amount || 0).toLocaleString('en-IN')}</p>
            <p><strong>Status:</strong> {receiptModal.status}</p>
          </div>
        </div>
      )}
    </div>
  );
}
