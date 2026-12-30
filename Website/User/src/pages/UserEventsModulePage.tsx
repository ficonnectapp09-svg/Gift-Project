import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, ExternalLink, Gift, MapPin, Sparkles, Users, X } from 'lucide-react';
import { userApi } from '../services/userApi';

type PrimaryTab = 'my_events' | 'others_events';
type SecondaryFilter = 'all' | 'upcoming' | 'completed' | 'cancelled';

export function UserEventsModulePage() {
  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>('my_events');
  const [filter, setFilter] = useState<SecondaryFilter>('all');
  const [myData, setMyData] = useState<any>({ all: [], upcoming: [], ongoing: [], completed: [], cancelled: [], pending: [] });
  const [othersData, setOthersData] = useState<any>({ events: [], completedEvents: [], cancelledEvents: [], qrs: [], othersMeta: {}, platformLinks: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detailModal, setDetailModal] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [myRes, evRes, dashRes] = await Promise.all([
        userApi.getMyEvents(),
        userApi.getEvents(),
        userApi.getDashboard().catch(() => ({})),
      ]);
      setMyData(myRes || { all: [] });
      setOthersData({ ...(evRes || {}), platformLinks: dashRes?.platformLinks || {} });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const qrByWedding = new Map<string, string>();
  for (const q of othersData?.qrs || []) {
    if (!qrByWedding.has(String(q.weddingId))) {
      qrByWedding.set(String(q.weddingId), q.publicSlug);
    }
  }

  const getFilteredMyEvents = () => {
    const all = Array.isArray(myData?.all) ? myData.all : [];
    if (filter === 'all') return all;
    if (filter === 'upcoming') {
      return all.filter((e: any) => ['approved', 'upcoming', 'ongoing', 'pending_approval', 'draft'].includes(String(e.status)));
    }
    if (filter === 'completed') return all.filter((e: any) => e.status === 'completed');
    return all.filter((e: any) => e.status === 'cancelled');
  };

  const getFilteredOthersEvents = () => {
    const upcoming = Array.isArray(othersData?.events) ? othersData.events : [];
    const completed = Array.isArray(othersData?.completedEvents) ? othersData.completedEvents : [];
    const cancelled = Array.isArray(othersData?.cancelledEvents) ? othersData.cancelledEvents : [];
    if (filter === 'upcoming') return upcoming;
    if (filter === 'completed') return completed;
    if (filter === 'cancelled') return cancelled;
    return [...upcoming, ...completed, ...cancelled];
  };

  const openReadOnlyDetail = async (weddingId: string) => {
    setDetailLoading(true);
    try {
      const res = await userApi.getMyEventHistoryDetail(weddingId);
      setDetailModal(res);
    } catch {
      // ignore
    } finally {
      setDetailLoading(false);
    }
  };

  const myList = getFilteredMyEvents();
  const othersList = getFilteredOthersEvents();

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#17171C] dark:text-white">Events</h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            View events you own and events you are invited to or have contributed toward.
          </p>
        </div>
        <Link
          to="/events/register"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-xs font-semibold"
        >
          <Sparkles className="w-4 h-4" /> Register New Event
        </Link>
      </div>

      {/* Primary Tabs + Secondary Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 rounded-2xl p-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPrimaryTab('my_events')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              primaryTab === 'my_events' ? 'bg-[#780B2C] text-white' : 'text-[#64748B] hover:bg-[#FAF9F6]'
            }`}
          >
            My Events ({(myData?.all || []).length})
          </button>
          <button
            type="button"
            onClick={() => setPrimaryTab('others_events')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              primaryTab === 'others_events' ? 'bg-[#780B2C] text-white' : 'text-[#64748B] hover:bg-[#FAF9F6]'
            }`}
          >
            Others&apos; Events ({(othersData?.events || []).length + (othersData?.completedEvents || []).length + (othersData?.cancelledEvents || []).length})
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((fKey) => (
            <button
              key={fKey}
              type="button"
              onClick={() => setFilter(fKey)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border transition ${
                filter === fKey
                  ? 'bg-[#F6E4E8] text-[#780B2C] border-[#780B2C]/30'
                  : 'border-[#E8E7E4] text-[#64748B]'
              }`}
            >
              {fKey}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-6 space-y-2">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <button type="button" onClick={load} className="px-4 py-1.5 rounded-xl bg-[#780B2C] text-white text-xs font-semibold">
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="text-sm text-[#64748B] py-8">Loading events...</p>
      ) : primaryTab === 'my_events' ? (
        myList.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-10 text-center space-y-2">
            <p className="text-sm text-[#64748B]">No owned events match this filter.</p>
            <Link to="/events/register" className="inline-block text-xs font-semibold text-[#780B2C] underline">
              Become an Event Owner
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {myList.map((ev: any) => {
              const title = ev.brideName && ev.groomName ? `${ev.brideName} & ${ev.groomName}` : ev.honoreeName || ev.eventName;
              const isActiveApproved = ['approved', 'upcoming', 'ongoing'].includes(String(ev.status));
              const photo = ev.eventPhotos?.[0];
              return (
                <div key={ev._id} className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 overflow-hidden flex flex-col">
                  {photo && <img src={photo} alt={title} className="w-full h-40 object-cover" />}
                  <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-mono font-bold text-[#780B2C]">{ev.weddingCode}</span>
                        <div className="flex gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FAF1DC] text-[#9A6B11] text-[10px] font-bold uppercase">
                            {String(ev.familySide || 'host')} Family
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E2F3EB] text-[#075A46] text-[10px] font-bold uppercase">
                            {ev.status}
                          </span>
                        </div>
                      </div>
                      <h3 className="text-base font-bold text-[#17171C] dark:text-white">{title}</h3>
                      <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(ev.weddingDate).toLocaleDateString('en-IN')} • {ev.weddingTime || '—'}
                      </p>
                      <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" />
                        {ev.venue || '—'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-center">
                        <div className="rounded-xl bg-[#FAF9F6] dark:bg-slate-800 p-2">
                          <p className="text-[10px] text-[#64748B] dark:text-slate-400">Guests</p>
                          <p className="text-xs font-bold text-[#17171C] dark:text-white">{ev.summary?.guestCount ?? 0}</p>
                        </div>
                        <div className="rounded-xl bg-[#E2F3EB]/70 dark:bg-emerald-950/40 p-2">
                          <p className="text-[10px] text-[#64748B] dark:text-slate-400">Money Received</p>
                          <p className="text-xs font-bold text-[#075A46] dark:text-emerald-300">
                            ₹{Number(ev.summary?.totalConfirmedMoi || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#F6E4E8]/70 dark:bg-rose-950/40 p-2">
                          <p className="text-[10px] text-[#64748B] dark:text-slate-400">Gifts Received</p>
                          <p className="text-xs font-bold text-[#780B2C] dark:text-rose-300">{ev.summary?.physicalCount ?? 0}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => openReadOnlyDetail(ev._id)}
                        className="flex-1 py-2 px-3 rounded-xl border border-[#780B2C] text-[#780B2C] text-xs font-semibold hover:bg-[#FAF6ED]"
                      >
                        View Event Details
                      </button>
                      {isActiveApproved && othersData?.platformLinks?.familyWebUrl && (
                        <a
                          href={othersData.platformLinks.familyWebUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 py-2 px-3 rounded-xl bg-[#075A46] text-white text-xs font-semibold"
                        >
                          Manage in Family <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : othersList.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-10 text-center space-y-2">
          <p className="text-sm text-[#64748B]">
            No upcoming invitations yet. Open an invitation link or scan an invitation QR code.
          </p>
          <Link to="/scan" className="inline-block text-xs font-semibold text-[#780B2C] underline">
            Scan an Event QR or Open Invitation Link
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {othersList.map((ev: any) => {
            const slug = qrByWedding.get(String(ev._id)) || ev.weddingCode;
            const meta = othersData?.othersMeta?.[String(ev._id)] || {};
            const title = ev.brideName && ev.groomName ? `${ev.brideName} & ${ev.groomName}` : ev.honoreeName || ev.eventName;
            const photo = ev.eventPhotos?.[0];
            return (
              <div key={ev._id} className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 overflow-hidden flex flex-col">
                {photo && <img src={photo} alt={title} className="w-full h-36 object-cover" />}
                <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#FAF1DC] text-[#9A6B11] text-[10px] font-bold">
                        {meta.invitingFamily || 'Inviting Family'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F6E4E8] text-[#780B2C] text-[10px] font-bold uppercase">
                        {ev.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#17171C] dark:text-white">{title}</h3>
                    <p className="text-xs text-[#64748B]">
                      {new Date(ev.weddingDate).toLocaleDateString('en-IN')} • {ev.weddingTime || '—'}
                    </p>
                    <p className="text-xs text-[#64748B] truncate">{ev.venue || '—'}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-semibold">
                      <span className="px-2 py-0.5 rounded-lg bg-[#FAF9F6] border border-[#E8E7E4]">
                        RSVP: {meta.rsvpStatus || 'pending'}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#E2F3EB] text-[#075A46]">
                        Gift: {meta.giftContributionStatus === 'contributed' ? 'Sent' : meta.giftContributionStatus === 'pending' ? 'Pending' : 'Not Sent'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Link
                      to={`/invite/${encodeURIComponent(slug)}`}
                      className="flex-1 text-center py-2 rounded-xl border border-[#075A46] text-[#075A46] text-xs font-semibold hover:bg-[#E2F3EB]/40"
                    >
                      View Invitation
                    </Link>
                    {meta.canContribute && (
                      <Link
                        to={`/invite/${encodeURIComponent(slug)}#gift`}
                        className="flex-1 text-center py-2 rounded-xl bg-[#780B2C] text-white text-xs font-semibold hover:bg-[#650824]"
                      >
                        Send Gift
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Read-Only Event Details Modal */}
      {(detailModal || detailLoading) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {detailLoading ? 'Loading Event Details...' : `${detailModal?.wedding?.eventName || 'Event Details'} (${detailModal?.wedding?.weddingCode || ''})`}
              </h3>
              <button type="button" onClick={() => setDetailModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            {detailModal && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#FAF9F6] p-3">
                    <p className="text-[#64748B] flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Guests</p>
                    <p className="text-base font-bold mt-1">{(detailModal.guests || []).length}</p>
                  </div>
                  <div className="rounded-xl bg-[#E2F3EB] p-3">
                    <p className="text-[#64748B] flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Contributors</p>
                    <p className="text-base font-bold mt-1">{(detailModal.contributors || []).length}</p>
                  </div>
                  <div className="rounded-xl bg-[#F6E4E8] p-3">
                    <p className="text-[#64748B] flex items-center gap-1"><Gift className="w-3.5 h-3.5" /> Moi Records</p>
                    <p className="text-base font-bold mt-1">{(detailModal.moiTransactions || []).length}</p>
                  </div>
                </div>
                <p className="text-[#64748B]">
                  Read-only historical snapshot for {String(detailModal.familySide || 'host').toUpperCase()} Family.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
