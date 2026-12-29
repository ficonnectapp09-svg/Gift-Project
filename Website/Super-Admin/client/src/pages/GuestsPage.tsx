import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Download, History } from 'lucide-react';
import { guestsApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { downloadBlob } from '../utils/formatters';
import { PaginationMeta } from '../types';

export function GuestsPage() {
  const { notify } = useToast();
  const { hasPermission } = useAuth();

  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [familySide, setFamilySide] = useState('both');
  const [rsvpStatus, setRsvpStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [historyData, setHistoryData] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    weddingId: '',
    familySide: 'bride',
    fullName: '',
    phone: '',
    email: '',
    relationship: '',
    city: '',
    guestCategory: 'family',
    invitedCount: 1,
    rsvpStatus: 'pending',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await guestsApi.list({
        page,
        limit: 15,
        search: search || undefined,
        familySide: familySide !== 'both' ? familySide : undefined,
        rsvpStatus: rsvpStatus !== 'all' ? rsvpStatus : undefined,
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, familySide, rsvpStatus, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (createOpen) {
      weddingsApi.list({ limit: 100 }).then((r) => setWeddings(r.items || [])).catch(() => {});
    }
  }, [createOpen]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await guestsApi.create(form);
      notify('Guest added successfully', 'success');
      setCreateOpen(false);
      setForm({ weddingId: '', familySide: 'bride', fullName: '', phone: '', email: '', relationship: '', city: '', guestCategory: 'family', invitedCount: 1, rsvpStatus: 'pending' });
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleAttendance = async (guest: Record<string, unknown>) => {
    try {
      await guestsApi.update(String(guest._id), { attended: !guest.attended });
      notify('Guest attendance updated', 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleExport = async () => {
    try {
      const blob = await guestsApi.exportCsv({ familySide, rsvpStatus });
      downloadBlob(blob, 'guests-export.csv');
      notify('Guests CSV exported', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openHistory = async (id: string) => {
    try {
      setHistoryData(await guestsApi.history(id));
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'guestCode', header: 'Guest ID', render: (r) => <span className="font-semibold">{String(r.guestCode)}</span> },
    {
      key: 'fullName',
      header: 'Guest Name',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{String(r.fullName)}</div>
          <div className="text-xs text-slate-500">{String(r.phone)} {r.city ? `• ${String(r.city)}` : ''}</div>
        </div>
      ),
    },
    {
      key: 'wedding',
      header: 'Wedding',
      render: (r) => {
        const w = r.weddingId as { weddingCode?: string; brideName?: string; groomName?: string } | null;
        return w ? <span className="text-xs">{w.weddingCode} ({w.brideName} & {w.groomName})</span> : '-';
      },
    },
    { key: 'familySide', header: 'Family Side', render: (r) => <StatusBadge status={String(r.familySide)} /> },
    { key: 'invitationStatus', header: 'Invitation', render: (r) => <StatusBadge status={String(r.invitationStatus)} /> },
    { key: 'rsvpStatus', header: 'RSVP', render: (r) => <StatusBadge status={String(r.rsvpStatus)} /> },
    {
      key: 'attended',
      header: 'Attendance',
      render: (r) => (
        <button
          type="button"
          onClick={() => toggleAttendance(r)}
          className={`px-2.5 py-1 rounded-full text-xs font-medium border ${r.attended ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-50 text-slate-600 border-slate-200'}`}
        >
          {r.attended ? 'Attended' : 'Mark Present'}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'History',
      render: (r) => (
        <button type="button" onClick={() => openHistory(String(r._id))} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100" title="View Moi & Gift history">
          <History className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Guest Management"
        subtitle="Manage guests across weddings, isolated family sides, RSVP status, attendance, and contribution history"
        actions={
          <div className="flex items-center gap-2">
            {hasPermission('guests:export') ? (
              <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">
                <Download className="h-4 w-4" /> Export CSV
              </button>
            ) : null}
            {hasPermission('guests:create') ? (
              <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
                <Plus className="h-4 w-4" /> Add Guest
              </button>
            ) : null}
          </div>
        }
      />

      <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search guest name, phone, email, city...">
        <select value={familySide} onChange={(e) => { setFamilySide(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="both">Both Family Sides</option>
          <option value="bride">Bride Side</option>
          <option value="groom">Groom Side</option>
        </select>
        <select value={rsvpStatus} onChange={(e) => { setRsvpStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="all">All RSVP</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="declined">Declined</option>
          <option value="maybe">Maybe</option>
        </select>
      </SearchFilterBar>

      <DataTable columns={columns} data={items} loading={loading} pagination={pagination} onPageChange={setPage} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Add Wedding Guest">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Wedding" required>
            <select required className={inputCls} value={form.weddingId} onChange={(e) => setForm({ ...form, weddingId: e.target.value })}>
              <option value="">Select Wedding...</option>
              {weddings.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
            </select>
          </FormField>
          <FormField label="Family Side" required>
            <select required className={inputCls} value={form.familySide} onChange={(e) => setForm({ ...form, familySide: e.target.value })}>
              <option value="bride">Bride Family Side</option>
              <option value="groom">Groom Family Side</option>
            </select>
          </FormField>
          <FormField label="Full Name" required><input required className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></FormField>
          <FormField label="Phone" required><input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="Email"><input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="City"><input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></FormField>
          <FormField label="RSVP Status">
            <select className={inputCls} value={form.rsvpStatus} onChange={(e) => setForm({ ...form, rsvpStatus: e.target.value })}>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="declined">Declined</option>
              <option value="maybe">Maybe</option>
            </select>
          </FormField>
          <FormField label="Invited Count"><input type="number" min={1} className={inputCls} value={form.invitedCount} onChange={(e) => setForm({ ...form, invitedCount: Number(e.target.value) })} /></FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">{saving ? 'Saving...' : 'Add Guest'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyData)} onClose={() => setHistoryData(null)} title="Guest Moi & Gift Contribution History" maxWidthClass="max-w-3xl">
        <pre className="text-xs bg-slate-50 p-4 rounded-lg border border-slate-200 overflow-x-auto max-h-96">
          {JSON.stringify(historyData, null, 2)}
        </pre>
      </Modal>
    </div>
  );
}
