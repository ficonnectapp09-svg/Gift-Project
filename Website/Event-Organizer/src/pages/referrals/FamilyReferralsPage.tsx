import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, MessageSquarePlus } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ErrorState } from '../../components/common/FeedbackStates';

export function FamilyReferralsPage() {
  const { showToast } = useToast();
  const [result, setResult] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [familySide, setFamilySide] = useState('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [newRef, setNewRef] = useState({
    referredContactName: '',
    referredPhone: '',
    referredEmail: '',
    familySide: 'bride',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [selectedRef, setSelectedRef] = useState<any>(null);
  const [noteInput, setNoteInput] = useState('');

  const loadReferrals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.listReferrals({
        page,
        limit: 10,
        status,
        familySide,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, familySide, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadReferrals();
    }, 250);
    return () => clearTimeout(t);
  }, [loadReferrals]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await organizerApi.createReferral(newRef);
      showToast('Family referral submitted successfully', 'success');
      setCreateOpen(false);
      setNewRef({ referredContactName: '', referredPhone: '', referredEmail: '', familySide: 'bride', notes: '' });
      void loadReferrals();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRef || !noteInput.trim()) return;
    try {
      const updated = await organizerApi.addReferralNote(selectedRef._id, noteInput);
      setSelectedRef({ ...selectedRef, followUpNotes: updated.followUpNotes });
      setNoteInput('');
      showToast('Follow-up note added', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'contact',
      header: 'Family Contact',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.referredContactName || 'Referred Family'}</p>
          <p className="text-xs text-slate-500">{r.referredPhone || r.referredEmail || '—'}</p>
        </div>
      ),
    },
    {
      key: 'side',
      header: 'Side',
      render: (r) => (r.familySide ? <StatusBadge status={r.familySide} /> : <span className="text-xs text-slate-400">Unspecified</span>),
    },
    {
      key: 'wedding',
      header: 'Assigned Wedding',
      render: (r) =>
        r.weddingId ? (
          <div>
            <p className="font-mono text-xs font-semibold text-slate-800">{r.weddingId.weddingCode}</p>
            <p className="text-xs text-slate-500">
              {r.weddingId.brideName} & {r.weddingId.groomName}
            </p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Not linked yet</span>
        ),
    },
    {
      key: 'date',
      header: 'Referral Date',
      render: (r) => <span className="text-xs">{formatDate(r.createdAt)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search name, phone, email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs w-60"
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
            <option value="all">All Statuses</option>
            <option value="registered">Registered</option>
            <option value="wedding_created">Wedding Created</option>
            <option value="wedding_approved">Wedding Approved</option>
            <option value="qualified">Qualified</option>
            <option value="rejected">Rejected</option>
          </select>
          <select
            value={familySide}
            onChange={(e) => {
              setFamilySide(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
          >
            <option value="all">All Sides</option>
            <option value="bride">Bride Family</option>
            <option value="groom">Groom Family</option>
          </select>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Submit Family Referral
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadReferrals} />
      ) : (
        <DataTable
          columns={columns}
          data={result.items}
          loading={loading}
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          onPageChange={setPage}
          onRowClick={(row) => setSelectedRef(row)}
          emptyTitle="No family referrals yet"
          emptyDescription="Share your referral code or submit a new family referral to begin onboarding."
        />
      )}

      {/* Submit Referral Modal */}
      <Modal open={createOpen} title="Submit Family Referral" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Family Contact Name</label>
            <input
              type="text"
              required
              value={newRef.referredContactName}
              onChange={(e) => setNewRef({ ...newRef, referredContactName: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input
                type="text"
                required
                value={newRef.referredPhone}
                onChange={(e) => setNewRef({ ...newRef, referredPhone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Family Side</label>
              <select
                value={newRef.familySide}
                onChange={(e) => setNewRef({ ...newRef, familySide: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="bride">Bride Family</option>
                <option value="groom">Groom Family</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
            <input
              type="email"
              value={newRef.referredEmail}
              onChange={(e) => setNewRef({ ...newRef, referredEmail: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Notes</label>
            <textarea
              rows={3}
              value={newRef.notes}
              onChange={(e) => setNewRef({ ...newRef, notes: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs font-medium text-slate-600">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Referral'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Referral Detail Modal */}
      <Modal open={Boolean(selectedRef)} title="Referral Details & Follow-up" onClose={() => setSelectedRef(null)}>
        {selectedRef && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-slate-900">{selectedRef.referredContactName}</h4>
                <p className="text-xs text-slate-500">
                  {selectedRef.referredPhone} {selectedRef.referredEmail ? `• ${selectedRef.referredEmail}` : ''}
                </p>
              </div>
              <StatusBadge status={selectedRef.status} />
            </div>

            {selectedRef.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <strong>Rejection Reason:</strong> {selectedRef.rejectionReason}
              </div>
            )}

            {selectedRef.weddingId && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-semibold text-slate-800">
                  Linked Wedding: {selectedRef.weddingId.weddingCode}
                </p>
                <p className="text-slate-600">
                  {selectedRef.weddingId.brideName} & {selectedRef.weddingId.groomName} • Status:{' '}
                  <StatusBadge status={selectedRef.weddingId.status} />
                </p>
              </div>
            )}

            <div>
              <h5 className="text-xs font-semibold text-slate-700 mb-2">Follow-up Notes</h5>
              <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                {(selectedRef.followUpNotes || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No follow-up notes added yet.</p>
                ) : (
                  selectedRef.followUpNotes.map((n: any, idx: number) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                      <p className="text-slate-800">{n.note}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a coordination follow-up note..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Add
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
