import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Plus, Search, UserCheck } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ErrorState } from '../../components/common/FeedbackStates';
import { DatePickerField, TimePickerField } from '../../components/common/DateTimePickers';
import { useToast } from '../../context/ToastContext';

export function WeddingsPage() {
  const [result, setResult] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const { showToast } = useToast();
  const [detail, setDetail] = useState<any>(null);
  const [eventTypes, setEventTypes] = useState<any[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lookupResult, setLookupResult] = useState<Record<string, any>>({});
  const [createForm, setCreateForm] = useState({
    eventTypeCode: 'wedding',
    eventName: 'Wedding Celebration',
    brideName: '',
    groomName: '',
    honoreeName: '',
    brideFamilyHead: '',
    bridePhone: '',
    groomFamilyHead: '',
    groomPhone: '',
    hostFamilyHead: '',
    hostPhone: '',
    weddingDate: '',
    weddingTime: '10:00 AM',
    venue: '',
    address: '',
    district: '',
    state: 'Tamil Nadu',
    pincode: '',
  });

  useEffect(() => {
    organizerApi.listEventTypes().then((d) => setEventTypes(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const loadWeddings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.listWeddings({
        page,
        limit: 10,
        status,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadWeddings();
    }, 250);
    return () => clearTimeout(t);
  }, [loadWeddings]);

  const openDetail = async (id: string) => {
    try {
      const data = await organizerApi.getWeddingDetail(id);
      setDetail(data);
    } catch {
      // ignore
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'code',
      header: 'Wedding ID',
      render: (w) => <span className="font-mono text-xs font-semibold text-slate-900">{w.weddingCode}</span>,
    },
    {
      key: 'title',
      header: 'Event / Couple',
      render: (w) => (
        <div>
          <p className="font-semibold text-slate-900">
            {w.brideName && w.groomName ? `${w.brideName} & ${w.groomName}` : w.honoreeName || w.eventName || 'Event'}
          </p>
          <p className="text-xs text-slate-500">
            {w.venue}, {w.district}
          </p>
        </div>
      ),
    },
    {
      key: 'date',
      header: 'Wedding Date',
      render: (w) => <span className="text-xs">{formatDate(w.weddingDate)}</span>,
    },
    {
      key: 'families',
      header: 'Family Onboarding',
      render: (w) => (
        <div className="flex flex-wrap gap-1">
          {w.brideFamilyId && <StatusBadge status={w.brideFamilyId.approvalStatus} />}
          {w.groomFamilyId && <StatusBadge status={w.groomFamilyId.approvalStatus} />}
          {!w.brideFamilyId && !w.groomFamilyId && <span className="text-xs text-slate-400">Pending</span>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Wedding Status',
      render: (w) => (
        <div className="flex items-center gap-2">
          <StatusBadge status={w.status} />
          {w.status === 'pending_approval' && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                await organizerApi.reviewWedding(w._id, { status: 'approved' });
                void loadWeddings();
              }}
              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
            >
              Approve &amp; Activate
            </button>
          )}
          {['approved', 'upcoming', 'ongoing'].includes(w.status) && (
            <button
              type="button"
              onClick={async (e) => {
                e.stopPropagation();
                await organizerApi.reviewWedding(w._id, { status: 'completed' });
                void loadWeddings();
              }}
              className="px-2 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-semibold"
            >
              Complete
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search wedding code, couple, city..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs w-64"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
        >
          <option value="all">All Wedding Statuses</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Register Event &amp; Onboard Family
        </button>
      </div>

      {eventTypes.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            Configured Event Types ({eventTypes.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {eventTypes.map((et) => (
              <span
                key={et._id || et.code}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100"
              >
                <span>{et.name}</span>
                <span className="text-[10px] uppercase text-indigo-500">({et.structure})</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={loadWeddings} />
      ) : (
        <DataTable
          columns={columns}
          data={result.items}
          loading={loading}
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          onPageChange={setPage}
          onRowClick={(w) => void openDetail(w._id)}
          emptyTitle="No referred weddings found"
          emptyDescription="Weddings created from your approved family referrals will appear here."
        />
      )}

      <Modal open={Boolean(detail)} title="Organizer Detailed Event Profile" onClose={() => setDetail(null)} maxWidth="max-w-3xl">
        {detail?.wedding && (
          <div className="space-y-4 text-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-mono font-semibold text-[#780B2C]">{detail.wedding.weddingCode} • {detail.wedding.eventName}</p>
                <h4 className="text-lg font-bold text-[#17171C]">
                  {detail.wedding.brideName && detail.wedding.groomName
                    ? `${detail.wedding.brideName} & ${detail.wedding.groomName}`
                    : detail.wedding.honoreeName || detail.wedding.eventName}
                </h4>
              </div>
              <StatusBadge status={detail.wedding.status} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4] text-xs">
              <div className="flex items-center gap-2 text-[#17171C]">
                <Calendar className="w-4 h-4 text-[#780B2C]" />
                <span>
                  {formatDate(detail.wedding.weddingDate)} ({detail.wedding.weddingTime})
                </span>
              </div>
              <div className="flex items-center gap-2 text-[#17171C]">
                <MapPin className="w-4 h-4 text-[#780B2C]" />
                <span>
                  {detail.wedding.venue}, {detail.wedding.district}, {detail.wedding.state}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {detail.wedding.brideFamilyId || detail.wedding.groomFamilyId ? (
                <>
                  <div className="p-3.5 rounded-xl border border-[#E8E7E4] bg-[#F6E4E8]/50 text-xs space-y-1">
                    <p className="font-semibold text-[#780B2C]">Bride Family</p>
                    {detail.wedding.brideFamilyId ? (
                      <>
                        <p className="text-[#17171C] font-medium">{detail.wedding.brideFamilyId.familyHeadName}</p>
                        <StatusBadge status={detail.wedding.brideFamilyId.approvalStatus} />
                      </>
                    ) : (
                      <p className="text-[#64748B]">Not registered yet</p>
                    )}
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#E8E7E4] bg-[#E2F3EB]/50 text-xs space-y-1">
                    <p className="font-semibold text-[#075A46]">Groom Family</p>
                    {detail.wedding.groomFamilyId ? (
                      <>
                        <p className="text-[#17171C] font-medium">{detail.wedding.groomFamilyId.familyHeadName}</p>
                        <StatusBadge status={detail.wedding.groomFamilyId.approvalStatus} />
                      </>
                    ) : (
                      <p className="text-[#64748B]">Not registered yet</p>
                    )}
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2 p-3.5 rounded-xl border border-[#E8E7E4] bg-[#FAF1DC]/50 text-xs space-y-1">
                  <p className="font-semibold text-[#780B2C]">Host Family</p>
                  <p className="text-[#17171C] font-medium">{detail.wedding.hostFamilyId?.familyHeadName || 'Host Family'}</p>
                  {detail.wedding.hostFamilyId?.approvalStatus && <StatusBadge status={detail.wedding.hostFamilyId.approvalStatus} />}
                </div>
              )}
            </div>

            {detail.invitationSummary && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3.5 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4] text-xs">
                <div><span className="text-[#64748B]">Imported Recipients:</span> <strong>{detail.invitationSummary.importedRecipients}</strong></div>
                <div><span className="text-[#64748B]">Prepared / Sent:</span> <strong>{detail.invitationSummary.sentOrAccepted}</strong></div>
                <div><span className="text-[#64748B]">Accepted / Maybe:</span> <strong>{detail.invitationSummary.acceptedRsvps} / {detail.invitationSummary.maybeRsvps}</strong></div>
                <div><span className="text-[#64748B]">Contributors:</span> <strong>{detail.invitationSummary.confirmedContributors}</strong></div>
              </div>
            )}

            {detail.financialOverview && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3.5 rounded-xl bg-[#E2F3EB]/50 border border-[#E8E7E4] text-xs">
                <div><span className="text-[#64748B]">Confirmed Moi:</span> <strong>{formatCurrency(detail.financialOverview.confirmedMoiTotal)}</strong></div>
                <div><span className="text-[#64748B]">Registry Gifts:</span> <strong>{formatCurrency(detail.financialOverview.confirmedGiftTotal)}</strong></div>
                <div><span className="text-[#64748B]">Gold Gifts:</span> <strong>{detail.financialOverview.goldGiftCount}</strong></div>
                <div><span className="text-[#64748B]">Travel Gifts:</span> <strong>{formatCurrency(detail.financialOverview.confirmedTravelTotal)}</strong></div>
              </div>
            )}

            {detail.commission && (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs flex items-center justify-between">
                <div>
                  <p className="font-semibold text-emerald-900">Commission ({detail.commission.commissionCode})</p>
                  <p className="text-emerald-700">Calculated: {formatCurrency(detail.commission.calculatedAmount)}</p>
                </div>
                <StatusBadge status={detail.commission.eligibilityStatus} />
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={createOpen} title="Register Event & Onboard Families" onClose={() => setCreateOpen(false)} maxWidth="max-w-2xl">
        <form
          className="space-y-4 text-xs"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await organizerApi.createWedding(createForm);
              showToast('Event submitted for approval & family onboarding created!', 'success');
              setCreateOpen(false);
              void loadWeddings();
            } catch (err) {
              showToast(extractErrorMessage(err), 'error');
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-[#64748B]">Event Type *</label>
              <select
                value={createForm.eventTypeCode}
                onChange={(e) => {
                  const found = eventTypes.find((et) => et.code === e.target.value);
                  setCreateForm((p) => ({ ...p, eventTypeCode: e.target.value, eventName: found?.name || p.eventName }));
                }}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-[#E8E7E4]"
              >
                {eventTypes.length > 0 ? (
                  eventTypes.map((et) => (
                    <option key={et.code} value={et.code}>{et.name} ({et.structure})</option>
                  ))
                ) : (
                  <option value="wedding">Wedding (dual)</option>
                )}
              </select>
            </div>
            <div>
              <label className="font-semibold text-[#64748B]">Event Title *</label>
              <input
                required
                value={createForm.eventName}
                onChange={(e) => setCreateForm((p) => ({ ...p, eventName: e.target.value }))}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-[#E8E7E4]"
              />
            </div>
          </div>

          {((eventTypes.find((et) => et.code === createForm.eventTypeCode)?.structure || (createForm.eventTypeCode === 'wedding' ? 'dual' : 'single')) === 'dual') ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4]">
              <div className="space-y-2">
                <p className="font-bold text-[#780B2C]">Bride &amp; Bride Family</p>
                <input required placeholder="Bride Name *" value={createForm.brideName} onChange={(e) => setCreateForm((p) => ({ ...p, brideName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                <input required placeholder="Bride Family Head *" value={createForm.brideFamilyHead} onChange={(e) => setCreateForm((p) => ({ ...p, brideFamilyHead: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                <div className="flex gap-1">
                  <input placeholder="Verified User Mobile" value={createForm.bridePhone} onChange={(e) => setCreateForm((p) => ({ ...p, bridePhone: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await organizerApi.lookupUserByPhone(createForm.bridePhone).catch(() => null);
                      setLookupResult((p) => ({ ...p, bride: res }));
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-[#780B2C] text-white font-semibold shrink-0"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                  </button>
                </div>
                {lookupResult.bride && (
                  <p className={`text-[11px] font-semibold ${lookupResult.bride.found ? 'text-[#075A46]' : 'text-amber-700'}`}>
                    {lookupResult.bride.found ? `Verified User: ${lookupResult.bride.user.name} (${lookupResult.bride.user.giftId})` : 'Not registered yet — invite user to register first'}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <p className="font-bold text-[#075A46]">Groom &amp; Groom Family</p>
                <input required placeholder="Groom Name *" value={createForm.groomName} onChange={(e) => setCreateForm((p) => ({ ...p, groomName: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                <input required placeholder="Groom Family Head *" value={createForm.groomFamilyHead} onChange={(e) => setCreateForm((p) => ({ ...p, groomFamilyHead: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                <div className="flex gap-1">
                  <input placeholder="Verified User Mobile" value={createForm.groomPhone} onChange={(e) => setCreateForm((p) => ({ ...p, groomPhone: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await organizerApi.lookupUserByPhone(createForm.groomPhone).catch(() => null);
                      setLookupResult((p) => ({ ...p, groom: res }));
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-[#075A46] text-white font-semibold shrink-0"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                  </button>
                </div>
                {lookupResult.groom && (
                  <p className={`text-[11px] font-semibold ${lookupResult.groom.found ? 'text-[#075A46]' : 'text-amber-700'}`}>
                    {lookupResult.groom.found ? `Verified User: ${lookupResult.groom.user.name} (${lookupResult.groom.user.giftId})` : 'Not registered yet — invite user to register first'}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#FAF9F6] border border-[#E8E7E4]">
              <input required placeholder="Honoree Name *" value={createForm.honoreeName} onChange={(e) => setCreateForm((p) => ({ ...p, honoreeName: e.target.value }))} className="px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
              <input required placeholder="Host Family Head *" value={createForm.hostFamilyHead} onChange={(e) => setCreateForm((p) => ({ ...p, hostFamilyHead: e.target.value }))} className="px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
              <div className="sm:col-span-2 flex gap-2">
                <input placeholder="Verified Host User Mobile" value={createForm.hostPhone} onChange={(e) => setCreateForm((p) => ({ ...p, hostPhone: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#E8E7E4] bg-white" />
                <button
                  type="button"
                  onClick={async () => {
                    const res = await organizerApi.lookupUserByPhone(createForm.hostPhone).catch(() => null);
                    setLookupResult((p) => ({ ...p, host: res }));
                  }}
                  className="px-3 py-2 rounded-xl bg-[#780B2C] text-white font-semibold shrink-0"
                >
                  Verify User
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DatePickerField label="Event Date" required value={createForm.weddingDate} onChange={(v) => setCreateForm((p) => ({ ...p, weddingDate: v }))} />
            <TimePickerField label="Event Time" required value={createForm.weddingTime} onChange={(v) => setCreateForm((p) => ({ ...p, weddingTime: v }))} />
            <input required placeholder="Venue Name *" value={createForm.venue} onChange={(e) => setCreateForm((p) => ({ ...p, venue: e.target.value }))} className="px-3 py-2 rounded-xl border border-[#E8E7E4]" />
            <input required placeholder="Address *" value={createForm.address} onChange={(e) => setCreateForm((p) => ({ ...p, address: e.target.value }))} className="px-3 py-2 rounded-xl border border-[#E8E7E4]" />
            <input required placeholder="District *" value={createForm.district} onChange={(e) => setCreateForm((p) => ({ ...p, district: e.target.value }))} className="px-3 py-2 rounded-xl border border-[#E8E7E4]" />
            <input required placeholder="6-digit Pincode *" value={createForm.pincode} onChange={(e) => setCreateForm((p) => ({ ...p, pincode: e.target.value }))} className="px-3 py-2 rounded-xl border border-[#E8E7E4]" />
          </div>

          <button type="submit" disabled={saving} className="w-full py-2.5 rounded-xl bg-[#780B2C] text-white font-semibold disabled:opacity-60">
            {saving ? 'Submitting...' : 'Submit Event & Family Onboarding'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
