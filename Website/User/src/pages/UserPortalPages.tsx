import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Search, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { userApi } from '../services/userApi';
import { DatePickerField } from '../components/DateTimePickers';
import { UpcomingEventCardGrid } from '../components/HeroInvitationArtwork';

export function MyInvitationsAndEventsPage({ mode }: { mode: 'invitations' | 'events' }) {
  const [data, setData] = useState<any>({ events: [], todayEvents: [], tomorrowEvents: [], completedEvents: [], cancelledEvents: [], qrs: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = mode === 'invitations' ? await userApi.getInvitations() : await userApi.getEvents();
      setData(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load events from backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [mode]);

  const qrByWedding = new Map<string, string>();
  for (const q of data?.qrs || []) {
    if (!qrByWedding.has(String(q.weddingId))) {
      qrByWedding.set(String(q.weddingId), q.publicSlug);
    }
  }

  const activeList =
    mode === 'invitations'
      ? data?.events || []
      : tab === 'completed'
        ? data?.completedEvents || []
        : tab === 'cancelled'
          ? data?.cancelledEvents || []
          : data?.events || [];

  const daysRemaining = (d: string) => {
    const diff = Math.ceil((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff > 1) return `In ${diff} days`;
    return `${Math.abs(diff)} days ago`;
  };

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{mode === 'invitations' ? 'My Invitations' : 'Upcoming & Past Events'}</h1>
        {mode === 'events' && (
          <div className="flex gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            {(['upcoming', 'completed', 'cancelled'] as const).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setTab(tKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  tab === tKey ? 'bg-rose-700 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tKey}
              </button>
            ))}
          </div>
        )}
      </div>

      {error ? (
        <div className="p-6 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 text-red-700 dark:text-red-300 space-y-2">
          <p className="text-sm font-semibold">{error}</p>
          <button type="button" onClick={load} className="px-4 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold">
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : activeList.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <p className="text-sm text-slate-500">No events found in this section.</p>
          <Link to="/scan" className="inline-block text-xs font-semibold text-rose-700 underline">
            Scan an Event QR or Open Invitation Link
          </Link>
        </div>
      ) : (
        <UpcomingEventCardGrid events={activeList} qrsByWedding={qrByWedding} />
      )}
    </div>
  );
}

export function MyContributionsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [receipt, setReceipt] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [year, setYear] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (category) params.category = category;
      if (year) params.year = year;
      const res = await userApi.getContributions(params);
      setItems(res.contributions || []);
      setSummary(res.summary || {});
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to retrieve gift history from backend');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [category, year]);

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    const blob = await userApi.exportContributions(format);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gift-project-history.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Lifetime Gift &amp; Moi History</h1>
          <p className="text-xs text-slate-500">Permanent record linked to your Gift Project account.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/history/families" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Family-wise History
          </Link>
          <button type="button" onClick={() => handleExport('xlsx')} className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" /> Excel
          </button>
          <button type="button" onClick={() => handleExport('pdf')} className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> PDF
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Confirmed Monetary Total</p>
          <p className="text-xl font-bold mt-1">₹{Number(summary.netConfirmedMonetary || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Confirmed Contributions</p>
          <p className="text-xl font-bold mt-1">{summary.confirmedCount || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Physical Gifts</p>
          <p className="text-xl font-bold mt-1">{summary.physicalGiftCount || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Est. Physical Value</p>
          <p className="text-xl font-bold mt-1">₹{Number(summary.physicalGiftEstimatedValue || 0).toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="flex-1 min-w-[220px] flex gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search event, family, or reference..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />
          <button type="submit" className="px-3.5 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1">
            <Search className="w-3.5 h-3.5" /> Filter
          </button>
        </form>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
          <option value="">All Categories</option>
          <option value="money_moi">Money Moi</option>
          <option value="product_gift">Product Gift</option>
          <option value="gold_gift">Gold / Silver</option>
          <option value="travel_gift">Travel Gift</option>
        </select>
        <select value={year} onChange={(e) => setYear(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
          <option value="">All Years</option>
          {[2026, 2025, 2024, 2023].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="p-6 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 text-red-700 dark:text-red-300 space-y-2">
          <p className="text-sm font-semibold">{error}</p>
          <button type="button" onClick={load} className="px-4 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold">
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading history...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">No contributions match your filters.</p>
      ) : (
        <div className="space-y-3">
          {items.map((tx: any) => {
            const ev = tx.event;
            const evTitle = ev?.brideName && ev?.groomName ? `${ev.brideName} & ${ev.groomName}` : ev?.honoreeName || ev?.eventName || 'Event';
            return (
              <div key={tx._id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {tx.isPhysicalGift ? tx.giftDetails : `₹${Number(tx.amount || 0).toLocaleString('en-IN')}`} • {evTitle}
                  </p>
                  <p className="text-xs text-slate-500">
                    {tx.transactionId} • {tx.familyName || tx.familySide} • {tx.category} • {tx.status} • {new Date(tx.transactedAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => setReceipt(await userApi.getReceipt(tx._id))}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  View Receipt
                </button>
              </div>
            );
          })}
        </div>
      )}

      {receipt && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 p-6 space-y-3 text-sm">
            <h3 className="font-bold text-lg">Digital Receipt — {receipt.receiptNumber}</h3>
            <p>Transaction ID: {receipt.transactionId}</p>
            <p>Amount: ₹{receipt.amount}</p>
            <p>Category: {receipt.category}</p>
            <p>Family: {receipt.familyName || receipt.familySide}</p>
            <p>Status: {receipt.status}</p>
            <p>Date: {new Date(receipt.transactedAt).toLocaleString('en-IN')}</p>
            <button type="button" onClick={() => setReceipt(null)} className="w-full py-2 rounded-xl bg-rose-700 text-white font-semibold">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function FamilyHistoryPage() {
  const [families, setFamilies] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    userApi
      .getFamilyHistory()
      .then((res) => {
        setFamilies(res || []);
        if (res?.length) setSelectedId(res[0].familyId);
      })
      .finally(() => setLoading(false));
  }, []);

  const selected = families.find((f) => f.familyId === selectedId);

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <h1 className="text-2xl font-bold">Family-Wise Gift History</h1>
      {loading ? (
        <p className="text-sm text-slate-500">Loading families...</p>
      ) : families.length === 0 ? (
        <p className="text-sm text-slate-500">No family contribution history found yet.</p>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            {families.map((f) => (
              <button
                key={f.familyId}
                type="button"
                onClick={() => setSelectedId(f.familyId)}
                className={`w-full text-left p-4 rounded-2xl border ${
                  selectedId === f.familyId
                    ? 'border-rose-700 bg-rose-50/50 dark:bg-rose-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <p className="font-bold text-sm">{f.familyName}</p>
                <p className="text-xs text-slate-500">
                  ₹{Number(f.totalMonetaryContributions || 0).toLocaleString('en-IN')} • {f.totalEvents} Events • {f.totalGiftContributions} Gifts
                </p>
              </button>
            ))}
          </div>

          {selected && (
            <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold">{selected.familyName}</h2>
                <p className="text-xs text-slate-500 capitalize">{selected.familySide} Family</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">Total Monetary</p>
                  <p className="font-bold">₹{Number(selected.totalMonetaryContributions).toLocaleString('en-IN')}</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">Total Events</p>
                  <p className="font-bold">{selected.totalEvents}</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-slate-800">
                  <p className="text-[11px] text-slate-500">Total Gifts</p>
                  <p className="font-bold">{selected.totalGiftContributions}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500">Year-wise Breakdown</h3>
                <div className="flex flex-wrap gap-2">
                  {selected.yearBreakdown.map((yb: any) => (
                    <span key={yb.year} className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
                      {yb.year}: ₹{yb.totalAmount.toLocaleString('en-IN')} ({yb.count})
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase text-slate-500">Transactions</h3>
                {selected.transactions.map((tx: any) => (
                  <div key={tx._id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs flex justify-between">
                    <span>{tx.transactionId} • {tx.category} • {new Date(tx.transactedAt).toLocaleDateString('en-IN')}</span>
                    <span className="font-bold">₹{tx.amount} ({tx.status})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const load = () => userApi.getNotifications().then(setItems).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <button
          type="button"
          onClick={async () => {
            await userApi.markAllNotificationsRead();
            load();
          }}
          className="text-xs font-semibold text-rose-700 hover:underline"
        >
          Mark all read
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No notifications yet.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n._id}
              className={`p-4 rounded-2xl border ${
                n.isRead ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800' : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300'
              } flex items-start justify-between gap-3`}
            >
              <div>
                <p className="font-semibold text-sm">{n.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={async () => {
                    await userApi.markNotificationRead(n._id);
                    load();
                  }}
                  className="text-xs font-semibold text-rose-700 shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProfileSettingsPage() {
  const { updateUser, logout } = useAuth();
  const { isDark, toggleDark, language, setLanguage } = useTheme();
  const [form, setForm] = useState<any>({
    name: '',
    phone: '',
    alternatePhone: '',
    email: '',
    familyName: '',
    dateOfBirth: '',
    address: {
      doorNumber: '',
      street: '',
      area: '',
      village: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India',
    },
  });
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneChange, setPhoneChange] = useState({ currentPassword: '', newPhone: '', otp: '', step: 'request', msg: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', msg: '' });

  useEffect(() => {
    userApi
      .getProfile()
      .then((p) => {
        if (p) {
          setForm({
            name: p.name || '',
            phone: p.phone || '',
            alternatePhone: p.alternatePhone || '',
            email: p.email || '',
            familyName: p.familyName || '',
            dateOfBirth: p.dateOfBirth ? String(p.dateOfBirth).slice(0, 10) : '',
            address: {
              doorNumber: p.address?.doorNumber || '',
              street: p.address?.street || '',
              area: p.address?.area || '',
              village: p.address?.village || '',
              city: p.address?.city || '',
              district: p.address?.district || '',
              state: p.address?.state || '',
              pincode: p.address?.pincode || '',
              country: p.address?.country || 'India',
            },
          });
        }
      })
      .catch((err: any) => setErrorMsg(err?.response?.data?.message || 'Unable to load profile'));
  }, []);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const updated = await userApi.updateProfile({
        name: form.name,
        alternatePhone: form.alternatePhone,
        familyName: form.familyName,
        dateOfBirth: form.dateOfBirth || undefined,
        preferredLanguage: language,
        address: form.address,
      });
      updateUser({ name: updated?.name, phone: updated?.phone, familyName: updated?.familyName });
      setSavedMsg('Profile saved and synchronized across Web & Mobile!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Unable to save profile');
    }
  };

  const updateAddr = (key: string, val: string) =>
    setForm((prev: any) => ({ ...prev, address: { ...prev.address, [key]: val } }));

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <h1 className="text-2xl font-bold">Profile &amp; Settings</h1>

      <form onSubmit={onSave} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="font-bold text-sm">Personal, Contact &amp; Family Details</h2>
        {errorMsg && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{errorMsg}</div>}
        {savedMsg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs">{savedMsg}</div>}

        <div className="grid sm:grid-cols-2 gap-3">
          <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full Name" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" required />
          <input type="email" value={form.email} disabled className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-sm opacity-75" />
          <input type="tel" value={form.phone} disabled placeholder="Primary Mobile (verified)" className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-sm opacity-75" />
          <input type="tel" value={form.alternatePhone} onChange={(e) => setForm({ ...form, alternatePhone: e.target.value })} placeholder="Alternate Mobile" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <input type="text" value={form.familyName} onChange={(e) => setForm({ ...form, familyName: e.target.value })} placeholder="Family Name" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
          <DatePickerField value={form.dateOfBirth} onChange={(v) => setForm({ ...form, dateOfBirth: v })} placeholder="Date of Birth (DD/MM/YYYY)" clearable />
        </div>

        <h2 className="font-bold text-sm pt-2">Address Information (Private)</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <input type="text" value={form.address.doorNumber} onChange={(e) => updateAddr('doorNumber', e.target.value)} placeholder="Door Number" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.street} onChange={(e) => updateAddr('street', e.target.value)} placeholder="Street" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.area} onChange={(e) => updateAddr('area', e.target.value)} placeholder="Area" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.village} onChange={(e) => updateAddr('village', e.target.value)} placeholder="Village" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.city} onChange={(e) => updateAddr('city', e.target.value)} placeholder="Town / City" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.district} onChange={(e) => updateAddr('district', e.target.value)} placeholder="District" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.state} onChange={(e) => updateAddr('state', e.target.value)} placeholder="State" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.pincode} onChange={(e) => updateAddr('pincode', e.target.value)} placeholder="Pincode" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="text" value={form.address.country} onChange={(e) => updateAddr('country', e.target.value)} placeholder="Country" className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
        </div>

        <button type="submit" className="px-6 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-semibold">
          Save Profile
        </button>
      </form>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="font-bold text-sm">Verified Mobile Number Change</h2>
        <p className="text-xs text-slate-500">Changing your primary mobile number preserves your permanent User ID and all historical records.</p>
        {phoneChange.msg && <p className="text-xs font-semibold text-rose-700">{phoneChange.msg}</p>}
        {phoneChange.step === 'request' ? (
          <div className="flex flex-wrap gap-2">
            <input type="password" value={phoneChange.currentPassword} onChange={(e) => setPhoneChange({ ...phoneChange, currentPassword: e.target.value })} placeholder="Current Password" className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
            <input type="tel" value={phoneChange.newPhone} onChange={(e) => setPhoneChange({ ...phoneChange, newPhone: e.target.value })} placeholder="New Mobile Number" className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await userApi.requestPhoneChange({ currentPassword: phoneChange.currentPassword, newPhone: phoneChange.newPhone });
                  setPhoneChange({ ...phoneChange, step: 'verify', msg: res?.devOtp ? `OTP (dev): ${res.devOtp}` : 'Verification OTP sent.' });
                } catch (err: any) {
                  setPhoneChange({ ...phoneChange, msg: err?.response?.data?.message || 'Verification request failed' });
                }
              }}
              className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold"
            >
              Send OTP
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <input type="text" value={phoneChange.otp} onChange={(e) => setPhoneChange({ ...phoneChange, otp: e.target.value })} placeholder="Enter 6-digit OTP" className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await userApi.verifyPhoneChange(phoneChange.otp);
                  setForm((p: any) => ({ ...p, phone: res.phone }));
                  updateUser({ phone: res.phone });
                  setPhoneChange({ currentPassword: '', newPhone: '', otp: '', step: 'request', msg: 'Mobile number verified and updated!' });
                } catch (err: any) {
                  setPhoneChange({ ...phoneChange, msg: err?.response?.data?.message || 'Invalid OTP' });
                }
              }}
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
            >
              Verify &amp; Update
            </button>
          </div>
        )}
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="font-bold text-sm">Change Password</h2>
        {pwForm.msg && <p className="text-xs font-semibold text-rose-700">{pwForm.msg}</p>}
        <div className="flex flex-wrap gap-2">
          <input type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} placeholder="Current Password" className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <input type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} placeholder="New Password" className="flex-1 min-w-[140px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs" />
          <button
            type="button"
            onClick={async () => {
              try {
                await userApi.changePassword(pwForm.currentPassword, pwForm.newPassword);
                setPwForm({ currentPassword: '', newPassword: '', msg: 'Password updated! Your history remains intact.' });
              } catch (err: any) {
                setPwForm({ ...pwForm, msg: err?.response?.data?.message || 'Password update failed' });
              }
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            Update Password
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={toggleDark} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">
            Theme: {isDark ? 'Dark' : 'Light'}
          </button>
          <button type="button" onClick={() => setLanguage(language === 'en' ? 'ta' : 'en')} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">
            Language: {language === 'en' ? 'English' : 'தமிழ்'}
          </button>
        </div>
        <button type="button" onClick={logout} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold">
          Logout
        </button>
      </div>
    </div>
  );
}

export function HelpSupportPage() {
  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-4">
      <h1 className="text-2xl font-bold">Help &amp; Support</h1>
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-sm text-slate-600 dark:text-slate-300">
        <p className="font-semibold text-slate-900 dark:text-white">How do I open an event invitation?</p>
        <p>Click the family’s shared WhatsApp/SMS link or scan the event Collection QR using our QR Scanner.</p>
        <p className="font-semibold text-slate-900 dark:text-white pt-3">How do I download my gift receipts?</p>
        <p>Sign in and go to Gift History to view receipts or export your lifetime history in Excel or PDF.</p>
      </div>
    </div>
  );
}
