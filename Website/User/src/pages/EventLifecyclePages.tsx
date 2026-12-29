import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, Gift, Handshake, Search, Users } from 'lucide-react';
import { userApi } from '../services/userApi';
import { DatePickerField, TimePickerField } from '../components/DateTimePickers';

export function RegisterEventPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRef = searchParams.get('ref') || '';
  const [step, setStep] = useState(1);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [form, setForm] = useState({
    eventTypeCode: 'wedding',
    eventName: 'Wedding Ceremony',
    familySide: 'bride',
    brideName: '',
    groomName: '',
    honoreeName: '',
    familyHeadName: '',
    weddingDate: '',
    weddingTime: '10:00 AM',
    venue: '',
    address: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
    referralCodeUsed: initialRef,
    description: '',
    greetingMessage: 'We cordially invite you and your family to celebrate with us.',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<any>(null);

  useEffect(() => {
    userApi
      .getEventTypes()
      .then((types) => {
        if (Array.isArray(types) && types.length > 0) {
          setEventTypes(types);
          setForm((f) => ({ ...f, eventTypeCode: types[0].code, eventName: types[0].name }));
        }
      })
      .catch(() => {});
  }, []);

  const selectedType = eventTypes.find((t) => t.code === form.eventTypeCode);
  const isDual = (selectedType?.structure || (form.eventTypeCode === 'wedding' ? 'dual' : 'single')) === 'dual';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await userApi.registerEvent({
        ...form,
        dynamicProfile: { description: form.description },
        greetingConfig: { message: form.greetingMessage },
      });
      setCreated(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to register event');
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-12">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-emerald-200 p-7 space-y-4 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h1 className="text-2xl font-bold">Event Submitted for Approval</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Code: <span className="font-bold">{created.weddingCode}</span> • Status:{' '}
            <span className="font-semibold uppercase">{created.status}</span>
          </p>
          <p className="text-xs text-slate-500">
            Once approved by the Event Organizer / Super Admin, your Event Owner permissions will activate automatically on your existing Gift Project account.
          </p>
          <button
            type="button"
            onClick={() => navigate('/my-events')}
            className="px-6 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-semibold"
          >
            Track Registration Status
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CalendarPlus className="w-6 h-6 text-rose-700" /> Become an Event Owner — Step {step} of 4
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Uses your permanent Gift Project identity. No duplicate account is created.
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{error}</div>}

      <form onSubmit={onSubmit} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        {step === 1 && (
          <div className="space-y-3">
            <p className="text-sm font-bold">Step 1: Select Event Type &amp; Family Structure</p>
            <select
              value={form.eventTypeCode}
              onChange={(e) => {
                const match = eventTypes.find((t) => t.code === e.target.value);
                setForm({ ...form, eventTypeCode: e.target.value, eventName: match?.name || form.eventName });
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            >
              {eventTypes.length > 0 ? (
                eventTypes.map((et) => (
                  <option key={et.code} value={et.code}>
                    {et.name} ({et.structure === 'dual' ? 'Dual Family' : 'Single Host Family'})
                  </option>
                ))
              ) : (
                <option value="wedding">Wedding (Dual Family)</option>
              )}
            </select>
            <input
              type="text"
              value={form.eventName}
              onChange={(e) => setForm({ ...form, eventName: e.target.value })}
              placeholder="Event Title *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              required
            />
            <button type="button" onClick={() => setStep(2)} className="w-full py-3 rounded-xl bg-rose-700 text-white text-sm font-semibold">
              Next: Family Details
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm font-bold">Step 2: {isDual ? 'Bride & Groom Family Details' : 'Host Family Details'}</p>
            {isDual && (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'bride', label: 'Registering as Bride Family' },
                  { key: 'groom', label: 'Registering as Groom Family' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setForm({ ...form, familySide: opt.key })}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition ${
                      form.familySide === opt.key
                        ? 'border-[#780B2C] bg-[#F6E4E8] text-[#780B2C]'
                        : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            {isDual ? (
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={form.brideName}
                  onChange={(e) => setForm({ ...form, brideName: e.target.value })}
                  placeholder="Bride Name *"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  required
                />
                <input
                  type="text"
                  value={form.groomName}
                  onChange={(e) => setForm({ ...form, groomName: e.target.value })}
                  placeholder="Groom Name *"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  required
                />
              </div>
            ) : (
              <input
                type="text"
                value={form.honoreeName}
                onChange={(e) => setForm({ ...form, honoreeName: e.target.value })}
                placeholder="Honoree Name *"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                required
              />
            )}
            <input
              type="text"
              value={form.familyHeadName}
              onChange={(e) => setForm({ ...form, familyHeadName: e.target.value })}
              placeholder="Inviting Family Head Name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl border border-slate-300 text-sm font-semibold">Back</button>
              <button type="button" onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl bg-rose-700 text-white text-sm font-semibold">Next: Event &amp; Venue</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-sm font-bold">Step 3: Event Date, Venue &amp; Greeting</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <DatePickerField label="Event Date" required value={form.weddingDate} onChange={(v) => setForm({ ...form, weddingDate: v })} />
              <TimePickerField label="Event Time" required value={form.weddingTime} onChange={(v) => setForm({ ...form, weddingTime: v })} />
              <input type="text" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} placeholder="Venue Name *" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" required />
              <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Venue Address *" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" required />
              <input type="text" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} placeholder="District *" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" required />
              <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State *" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" required />
              <input type="text" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="Pincode *" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" required />
              <input type="text" value={form.referralCodeUsed} onChange={(e) => setForm({ ...form, referralCodeUsed: e.target.value })} placeholder="Organizer Referral Code (optional)" className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
            </div>
            <textarea rows={2} value={form.greetingMessage} onChange={(e) => setForm({ ...form, greetingMessage: e.target.value })} placeholder="Family Greeting" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl border border-slate-300 text-sm font-semibold">Back</button>
              <button type="button" onClick={() => setStep(4)} className="flex-1 py-3 rounded-xl bg-rose-700 text-white text-sm font-semibold">Review &amp; Submit</button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <p className="text-sm font-bold">Step 4: Review &amp; Submit</p>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800 p-4 text-xs space-y-1">
              <p><strong>Event:</strong> {form.eventName} ({form.eventTypeCode})</p>
              <p><strong>Date &amp; Venue:</strong> {form.weddingDate} • {form.weddingTime} • {form.venue}, {form.district}</p>
              <p><strong>Family:</strong> {form.familyHeadName || (isDual ? `${form.brideName} & ${form.groomName}` : form.honoreeName)}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl border border-slate-300 text-sm font-semibold">Back</button>
              <button type="submit" disabled={busy} className="flex-1 py-3 rounded-xl bg-rose-700 text-white text-sm font-semibold disabled:opacity-60">
                {busy ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

export function MyEventHistoryPage() {
  const [data, setData] = useState<any>({});
  const [tab, setTab] = useState<'upcoming' | 'pending' | 'ongoing' | 'completed' | 'cancelled' | 'archived'>('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    userApi
      .getMyEvents()
      .then(setData)
      .catch((err: any) => setError(err?.response?.data?.message || 'Unable to load event history'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const list = data?.[tab] || [];

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My Event History</h1>
        <Link to="/events/register" className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold">
          + Register New Event
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['upcoming', 'pending', 'ongoing', 'completed', 'cancelled', 'archived'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize ${
              tab === k ? 'bg-rose-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {k} ({(data?.[k] || []).length})
          </button>
        ))}
      </div>

      {error ? (
        <div className="p-5 rounded-2xl bg-red-50 text-red-700 text-xs space-y-2">
          <p>{error}</p>
          <button type="button" onClick={load} className="px-3.5 py-1.5 rounded-lg bg-rose-700 text-white font-semibold">Retry</button>
        </div>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading your events...</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-slate-500">No {tab} events found.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {list.map((ev: any) => {
            const title = ev.brideName && ev.groomName ? `${ev.brideName} & ${ev.groomName}` : ev.honoreeName || ev.eventName;
            return (
              <div key={ev._id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-rose-700">{ev.weddingCode} • {ev.eventName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-semibold uppercase">{ev.status}</span>
                </div>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="text-xs text-slate-500">
                  {new Date(ev.weddingDate).toLocaleDateString('en-IN')} • {ev.venue}
                </p>
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-slate-500">Confirmed Moi</p>
                    <p className="font-bold">₹{Number(ev.summary?.totalConfirmedMoi || 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-slate-500">Cash / Digital</p>
                    <p className="font-bold">₹{ev.summary?.cashTotal || 0} / ₹{ev.summary?.digitalTotal || 0}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-slate-500">Physical Gifts</p>
                    <p className="font-bold">{ev.summary?.physicalCount || 0}</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Collection: {ev.collectionStatus || 'open'} • Settlement: {ev.settlementStatus || 'pending'} • Fulfillment: {ev.fulfillmentStatus || 'pending'}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function GiftsReceivedPage() {
  const [data, setData] = useState<any>({ items: [], summary: {} });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getGiftsReceived(search ? { search } : undefined);
      setData(res);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load gifts received');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Gift className="w-6 h-6 text-rose-700" /> Gifts Received
        </h1>
        <p className="text-xs text-slate-500">All gifts and Money Moi received across events you owned or managed.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Confirmed Monetary Received</p>
          <p className="text-xl font-bold">₹{Number(data.summary?.netConfirmedMonetary || 0).toLocaleString('en-IN')}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Confirmed Contributions</p>
          <p className="text-xl font-bold">{data.summary?.confirmedCount || 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500">Physical Gifts</p>
          <p className="text-xl font-bold">{data.summary?.physicalGiftCount || 0}</p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search contributor, event, or reference..."
          className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
        />
        <button type="submit" className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1">
          <Search className="w-3.5 h-3.5" /> Search
        </button>
      </form>

      {error ? (
        <div className="p-5 rounded-2xl bg-red-50 text-red-700 text-xs space-y-2">
          <p>{error}</p>
          <button type="button" onClick={load} className="px-3.5 py-1.5 rounded-lg bg-rose-700 text-white font-semibold">Retry</button>
        </div>
      ) : loading ? (
        <p className="text-sm text-slate-500">Loading...</p>
      ) : (data.items || []).length === 0 ? (
        <p className="text-sm text-slate-500">No gifts received recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {data.items.map((item: any) => (
            <div key={item._id} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {item.counterpartyName || 'Contributor'} — {item.isPhysicalGift ? item.giftDetails : `₹${Number(item.amount || 0).toLocaleString('en-IN')}`}
                </p>
                <p className="text-xs text-slate-500">
                  {item.transactionId} • {item.category} • {item.paymentMethod} • {item.status} • {new Date(item.transactedAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GiftRelationshipsPage() {
  const [mode, setMode] = useState<'families' | 'persons'>('families');
  const [families, setFamilies] = useState<any[]>([]);
  const [persons, setPersons] = useState<any[]>([]);
  const [claimTxId, setClaimTxId] = useState('');
  const [claimPhone, setClaimPhone] = useState('');
  const [claimMsg, setClaimMsg] = useState('');
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    Promise.all([userApi.getFamilyRelationships(), userApi.getPersonRelationships()])
      .then(([f, p]) => {
        setFamilies(f || []);
        setPersons(p || []);
      })
      .catch((err: any) => setError(err?.response?.data?.message || 'Unable to load gift relationships'));
  };

  useEffect(() => {
    load();
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimMsg('');
    try {
      const res = await userApi.claimContribution({ transactionId: claimTxId, phone: claimPhone });
      setClaimMsg(`Claimed ${res.transactionId} successfully!`);
      setClaimTxId('');
    } catch (err: any) {
      setClaimMsg(err?.response?.data?.message || 'Claim verification failed');
    }
  };

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Handshake className="w-6 h-6 text-rose-700" /> Lifetime Gift Relationships
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('families')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
              mode === 'families' ? 'bg-rose-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Family-wise ({families.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('persons')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold ${
              mode === 'persons' ? 'bg-rose-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
            }`}
          >
            Person-wise ({persons.length})
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(mode === 'families' ? families : persons).map((row: any) => (
          <div key={row.familyId || row.personUserId} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
            <h3 className="font-bold">{row.familyName || row.personName}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30">
                <p className="text-slate-500">Given</p>
                <p className="font-bold text-rose-700">₹{Number(row.totalGivenMonetary || 0).toLocaleString('en-IN')}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30">
                <p className="text-slate-500">Received</p>
                <p className="font-bold text-emerald-700">₹{Number(row.totalReceivedMonetary || 0).toLocaleString('en-IN')}</p>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              {row.givenCount || 0} given • {row.receivedCount || 0} received
            </p>
          </div>
        ))}
      </div>

      <form onSubmit={handleClaim} className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="text-sm font-bold">Claim Unlinked Historical Cash / Gift Record</h2>
        <p className="text-xs text-slate-500">Enter your transaction reference and verified mobile number to associate an older collector-recorded gift with your permanent account.</p>
        {claimMsg && <p className="text-xs font-semibold text-rose-700">{claimMsg}</p>}
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={claimTxId}
            onChange={(e) => setClaimTxId(e.target.value)}
            placeholder="Transaction Reference (e.g. MOI-...)"
            className="flex-1 min-w-[180px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
            required
          />
          <input
            type="tel"
            value={claimPhone}
            onChange={(e) => setClaimPhone(e.target.value)}
            placeholder="Recorded Mobile Number"
            className="flex-1 min-w-[160px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
            required
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Verify &amp; Claim
          </button>
        </div>
      </form>
    </div>
  );
}
