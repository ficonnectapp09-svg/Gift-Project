import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Gift,
  HeartHandshake,
  History,
  Link2,
  QrCode,
  Receipt,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { userApi } from '../services/userApi';
import { parseInvitationInput } from '../utils/invitationInput';
import { HeroInvitationArtwork, UpcomingEventCardGrid } from '../components/HeroInvitationArtwork';

export function UserDashboardPage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slugInput, setSlugInput] = useState('');
  const [slugError, setSlugError] = useState('');
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [platformNotice, setPlatformNotice] = useState('');

  const load = React.useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await userApi.getDashboard();
      setData(res);
      if (Array.isArray(res?.activeEventOwnerships)) {
        updateUser({ activeEventOwnerships: res.activeEventOwnerships });
      }
    } catch (err: any) {
      if (!silent) {
        setError(err?.response?.data?.message || 'Unable to load dashboard');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
    const onFocus = () => {
      if (!document.hidden) void load(true);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [load]);

  const handleRealtime = React.useCallback(() => {
    void load(true);
  }, [load]);

  useRealtimeSync(true, handleRealtime);

  const handleOpenLink = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInvitationInput(slugInput);
    if (!parsed.valid || !parsed.targetPath) {
      setSlugError(parsed.error || 'Invalid invitation code or link.');
      return;
    }
    setSlugError('');
    navigate(parsed.targetPath);
  };

  const quickActions = [
    { label: 'Register Event', to: '/events/register', icon: Sparkles, color: 'bg-rose-50 text-rose-700' },
    { label: 'My Event History', to: '/my-events', icon: Calendar, color: 'bg-amber-50 text-amber-700' },
    { label: 'Gifts Received', to: '/gifts-received', icon: Gift, color: 'bg-emerald-50 text-emerald-700' },
    { label: 'Gift Relationships', to: '/relationships', icon: HeartHandshake, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Scan QR', to: '/scan', icon: QrCode, color: 'bg-purple-50 text-purple-700' },
    { label: 'Gift History', to: '/contributions', icon: History, color: 'bg-teal-50 text-teal-700' },
    { label: 'Family History', to: '/history/families', icon: Users, color: 'bg-orange-50 text-orange-700' },
    { label: 'My Receipts', to: '/contributions', icon: Receipt, color: 'bg-slate-100 text-slate-700' },
  ];

  if (loading) {
    return <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-12 text-sm text-slate-500">Loading your dashboard...</div>;
  }

  if (error) {
    return (
      <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-12 space-y-3">
        <p className="text-sm text-red-600">{error}</p>
        <button type="button" onClick={() => void load(false)} className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold">
          Retry
        </button>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const qrsByWedding = new Map<string, string>();
  for (const q of data?.qrs || []) {
    if (!qrsByWedding.has(String(q.weddingId))) qrsByWedding.set(String(q.weddingId), q.publicSlug);
  }

  const activeOwnerships = Array.isArray(data?.activeEventOwnerships)
    ? data.activeEventOwnerships
    : Array.isArray(user?.activeEventOwnerships)
      ? user.activeEventOwnerships
      : [];
  const pendingRequests = Array.isArray(data?.pendingEventRequests) ? data.pendingEventRequests : [];
  const hasActiveOwnership = activeOwnerships.length > 0;

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-8">
      {!hasActiveOwnership && (
        <>
          {/* Two-Column Hero matching reference */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF1DC] text-[#780B2C] text-xs font-semibold border border-[#E8E7E4]">
                <span>{user?.isDemo ? 'Demo Session' : 'Welcome back,'}</span>
                <span className="font-bold">{user?.name || 'Guest User'}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#17171C] dark:text-white leading-tight">
                Welcome to <span className="text-[#780B2C]">Gift Project</span>
              </h1>
              <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-300 max-w-xl">
                Celebrate life&apos;s special moments with beautiful digital invitations, seamless gift contributions and joyful memories.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/scan" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-sm font-semibold shadow-sm">
                  <QrCode className="w-4 h-4" /> Scan QR
                </Link>
                <Link
                  to="/events/register"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#075A46] hover:bg-[#054435] text-white text-sm font-semibold shadow-sm"
                >
                  <Calendar className="w-4 h-4" /> Become an event owner
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6">
              <HeroInvitationArtwork />
            </div>
          </div>

          {/* Upcoming Events 3-Column Photo Grid matching reference */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#17171C] dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#780B2C]" /> Upcoming events
              </h2>
              <Link to="/events" className="text-xs font-semibold text-[#780B2C] hover:underline">
                View all →
              </Link>
            </div>
            <UpcomingEventCardGrid
              events={(data?.upcomingEvents || []).slice(0, 6)}
              qrsByWedding={qrsByWedding}
            />
          </section>
        </>
      )}

      {/* Event Owner Welcome Dashboard / Pending Approval / Become an Event Owner */}
      {(() => {
        if (hasActiveOwnership) {
          const primaryOwned = activeOwnerships[0];
          const ownedEventName = primaryOwned?.eventName || primaryOwned?.weddingId?.eventName || 'Your Approved Event';
          return (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-[#C9952A]/60 p-6 space-y-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#E2F3EB] text-[#075A46] text-[11px] font-bold">
                      Approved &amp; Active Event Owner ({activeOwnerships.length})
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F6E4E8] text-[#780B2C] text-[11px] font-bold uppercase">
                      {String(primaryOwned?.familySide || 'host')} Family
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-[#17171C] dark:text-white">{ownedEventName}</h2>
                  <p className="text-xs text-[#64748B]">
                    Use your existing Gift Project credentials to manage invitations, collection QR, guests, and gifts.
                  </p>
                </div>
                <Link to="/my-events" className="px-4 py-2 rounded-xl border border-[#E8E7E4] text-xs font-semibold hover:bg-[#FAF9F6]">
                  View My Event History
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800 border border-[#E8E7E4] dark:border-slate-700 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#17171C] dark:text-white">Family Website</h3>
                    <p className="text-xs text-[#64748B] mt-1">
                      Manage event profile, synced invitation recipients, bulk WhatsApp/SMS/Email sending, and financial reports.
                    </p>
                  </div>
                  {data?.platformLinks?.familyWebUrl ? (
                    <a
                      href={data.platformLinks.familyWebUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-xs font-semibold"
                    >
                      Open Website
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPlatformNotice('Family Website URL is not configured yet. Please contact support.')}
                      className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#780B2C]/60 text-white text-xs font-semibold"
                    >
                      Open Website
                    </button>
                  )}
                </div>

                <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-800 border border-[#E8E7E4] dark:border-slate-700 p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#17171C] dark:text-white">Family Mobile App</h3>
                    <p className="text-xs text-[#64748B] mt-1">
                      Import selected contacts from your phone, assign collectors, and track live Moi collections on the go.
                    </p>
                  </div>
                  {(() => {
                    const androidUrl = data?.platformLinks?.familyAndroidStoreUrl || data?.platformLinks?.familyAppDownloadUrl || '';
                    const iosUrl = data?.platformLinks?.familyIosStoreUrl || data?.platformLinks?.familyAppDownloadUrl || '';
                    const handleStoreRedirect = () => {
                      setPlatformNotice('');
                      const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
                      const isAndroid = /Android/i.test(ua);
                      const isIos = /iPhone|iPad|iPod/i.test(ua);

                      if (isAndroid) {
                        if (androidUrl) {
                          window.open(androidUrl, '_blank', 'noreferrer');
                        } else {
                          setPlatformNotice('Gift Project Family App is not yet published on Google Play Store.');
                        }
                        return;
                      }
                      if (isIos) {
                        if (iosUrl) {
                          window.open(iosUrl, '_blank', 'noreferrer');
                        } else {
                          setPlatformNotice('Gift Project Family App is not yet published on Apple App Store.');
                        }
                        return;
                      }
                      setStoreModalOpen(true);
                    };

                    return (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleStoreRedirect}
                          className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#075A46] hover:bg-[#054435] text-white text-xs font-semibold"
                        >
                          Open App
                        </button>
                        <button
                          type="button"
                          onClick={handleStoreRedirect}
                          className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl border border-[#075A46] text-[#075A46] text-xs font-semibold hover:bg-[#E2F3EB]/50"
                        >
                          Download App
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {platformNotice && (
                <div className="rounded-xl bg-[#FAF1DC] border border-[#C9952A]/40 px-4 py-2.5 text-xs font-semibold text-[#9A6B11]">
                  {platformNotice}
                </div>
              )}

              {storeModalOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                  <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-6 space-y-4 shadow-xl">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-[#17171C] dark:text-white">
                        Download Gift Project Family App
                      </h3>
                      <button
                        type="button"
                        onClick={() => setStoreModalOpen(false)}
                        className="text-xs font-semibold text-[#64748B] hover:text-[#17171C]"
                      >
                        Close
                      </button>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Choose your mobile platform store to download the official Gift Project Family application:
                    </p>
                    <div className="space-y-2.5">
                      {data?.platformLinks?.familyAndroidStoreUrl || data?.platformLinks?.familyAppDownloadUrl ? (
                        <a
                          href={data.platformLinks.familyAndroidStoreUrl || data.platformLinks.familyAppDownloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#075A46] hover:bg-[#054435] text-white text-xs font-semibold"
                        >
                          <span>Google Play Store (Android)</span>
                          <span>Open →</span>
                        </a>
                      ) : (
                        <div className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4] text-xs text-[#64748B]">
                          Google Play Store (Android) — Not yet published
                        </div>
                      )}

                      {data?.platformLinks?.familyIosStoreUrl || data?.platformLinks?.familyAppDownloadUrl ? (
                        <a
                          href={data.platformLinks.familyIosStoreUrl || data.platformLinks.familyAppDownloadUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="w-full inline-flex items-center justify-between px-4 py-3 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-xs font-semibold"
                        >
                          <span>Apple App Store (iOS)</span>
                          <span>Open →</span>
                        </a>
                      ) : (
                        <div className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4] text-xs text-[#64748B]">
                          Apple App Store (iOS) — Not yet published
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        }

        if (pendingRequests.length > 0) {
          const pending = pendingRequests[0];
          return (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-[#C9952A]/60 p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAF1DC] text-[#9A6B11] text-[11px] font-bold">
                    Pending Super Admin Approval ({pendingRequests.length})
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F6E4E8] text-[#780B2C] text-[11px] font-bold uppercase">
                    {String(pending?.familySide || 'host')} Family
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#17171C] dark:text-white">
                  {pending?.eventName || 'Event Registration Request'}
                </h2>
                <p className="text-xs text-[#64748B]">
                  Your Event Owner request is under Super Admin review. Family Website &amp; Family Mobile App cards will unlock automatically once approved.
                </p>
              </div>
              <Link
                to="/events/register"
                className="px-4 py-2.5 rounded-xl border border-[#780B2C] text-[#780B2C] text-xs font-semibold hover:bg-[#FAF6ED]"
              >
                Register Another Event
              </Link>
            </div>
          );
        }

        return (
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-700 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold">Planning a Celebration?</h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Create your event, invite your loved ones and manage all your gifts in one place.
            </p>
          </div>
          <Link to="/events/register" className="px-5 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-xs font-semibold">
            Become an Event Owner
          </Link>
        </div>
        );
      })()}

      {!hasActiveOwnership && (
        <>
          {/* KPI Cards (Pastel Palette) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/contributions" className="rounded-2xl bg-[#F6E4E8] border border-[#E8E7E4] p-5 hover:shadow-sm transition">
              <p className="text-xs font-medium text-[#64748B]">Lifetime Gifts Given</p>
              <p className="text-2xl font-bold text-[#17171C] mt-1">₹{Number(kpis.totalMonetaryContributions || 0).toLocaleString('en-IN')}</p>
            </Link>
            <Link to="/gifts-received" className="rounded-2xl bg-[#E2F3EB] border border-[#E8E7E4] p-5 hover:shadow-sm transition">
              <p className="text-xs font-medium text-[#64748B]">Lifetime Gifts Received</p>
              <p className="text-2xl font-bold text-[#17171C] mt-1">₹{Number(kpis.totalLifetimeGiftsReceived || 0).toLocaleString('en-IN')}</p>
            </Link>
            <Link to="/my-events" className="rounded-2xl bg-[#FAF1DC] border border-[#E8E7E4] p-5 hover:shadow-sm transition">
              <p className="text-xs font-medium text-[#64748B]">Events Conducted / Active</p>
              <p className="text-2xl font-bold text-[#17171C] mt-1">{kpis.totalEventsConducted || 0} / {kpis.activeOwnedEvents || 0}</p>
            </Link>
            <Link to="/relationships" className="rounded-2xl bg-[#EEE9F6] border border-[#E8E7E4] p-5 hover:shadow-sm transition">
              <p className="text-xs font-medium text-[#64748B]">Recipient Families</p>
              <p className="text-2xl font-bold text-[#17171C] mt-1">{kpis.totalRecipientFamilies || 0}</p>
            </Link>
          </div>

          {/* Quick Actions & Open Invitation Link */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <h2 className="text-sm font-bold">Quick Actions</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {quickActions.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <Link
                      key={qa.label}
                      to={qa.to}
                      className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-rose-300 flex flex-col items-start gap-2"
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${qa.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold">{qa.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleOpenLink}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 flex flex-col justify-between"
            >
              <div>
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-rose-700" /> Open Invitation Link
                </h2>
                <p className="text-xs text-slate-500 mt-1">Paste a WhatsApp invitation URL or event code.</p>
              </div>
              <input
                type="text"
                value={slugInput}
                onChange={(e) => {
                  setSlugInput(e.target.value);
                  if (slugError) setSlugError('');
                }}
                placeholder="https://.../invite/slug or REF-XXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                required
              />
              {slugError && <p className="text-xs text-red-600">{slugError}</p>}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-700 text-white text-xs font-semibold">
                Open Event Invitation
              </button>
            </form>
          </div>

          {/* Today's & Upcoming Events */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Today&apos;s &amp; Upcoming Events</h2>
                <Link to="/events" className="text-xs text-rose-700 font-semibold">View all</Link>
              </div>
              {(data?.upcomingEvents || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No upcoming invitations yet. Open an invitation link or scan an invitation QR code.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(data?.upcomingEvents || []).slice(0, 4).map((ev: any) => {
                    const slug = qrsByWedding.get(String(ev._id));
                    const title = ev.brideName && ev.groomName ? `${ev.brideName} & ${ev.groomName}` : ev.honoreeName || ev.eventName;
                    return (
                      <div key={ev._id} className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold">{title}</p>
                          <p className="text-xs text-slate-500">
                            {new Date(ev.weddingDate).toLocaleDateString('en-IN')} • {ev.venue}
                          </p>
                        </div>
                        {slug && (
                          <Link
                            to={`/invite/${encodeURIComponent(slug)}`}
                            className="px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold shrink-0"
                          >
                            Open
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-rose-700" /> Recent Contributions &amp; Receipts
                </h2>
                <Link to="/contributions" className="text-xs text-rose-700 font-semibold">Full History</Link>
              </div>
              {(data?.recentContributions || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-4">No contributions recorded yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {(data?.recentContributions || []).map((c: any) => (
                    <div key={c._id} className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">₹{Number(c.amount || 0).toLocaleString('en-IN')} • {c.category}</p>
                        <p className="text-xs text-slate-500">{c.transactionId} • {c.status}</p>
                      </div>
                      <Link to="/contributions" className="text-xs font-semibold text-rose-700">Receipt</Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
