import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, CheckCircle, XCircle, Trash2 } from 'lucide-react';
import { weddingsApi, organizersApi, brideFamiliesApi, groomFamiliesApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmDialog, Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatDate } from '../utils/formatters';
import { PaginationMeta } from '../types';
import { DatePickerField, TimePickerField } from '../components/common/DateTimePickers';

export function WeddingsPage() {
  const { notify } = useToast();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<string | null>(null);

  const [organizers, setOrganizers] = useState<Record<string, unknown>[]>([]);
  const [brideFamilies, setBrideFamilies] = useState<Record<string, unknown>[]>([]);
  const [groomFamilies, setGroomFamilies] = useState<Record<string, unknown>[]>([]);

  const [form, setForm] = useState({
    brideName: '',
    groomName: '',
    weddingDate: '',
    weddingTime: '09:30 AM',
    venue: '',
    address: '',
    state: '',
    district: '',
    pincode: '',
    organizerId: '',
    referralCodeUsed: '',
    brideFamilyId: '',
    groomFamilyId: '',
    status: 'pending_approval',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await weddingsApi.list({
        page,
        limit: 15,
        search: search || undefined,
        status: status !== 'all' ? status : undefined,
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, status, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!createOpen) return;
    Promise.all([
      organizersApi.list({ limit: 100 }).catch(() => ({ items: [] })),
      brideFamiliesApi.list({ limit: 100 }).catch(() => ({ items: [] })),
      groomFamiliesApi.list({ limit: 100 }).catch(() => ({ items: [] })),
    ]).then(([o, b, g]) => {
      setOrganizers(o.items || []);
      setBrideFamilies(b.items || []);
      setGroomFamilies(g.items || []);
    });
  }, [createOpen]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form };
      if (!payload.organizerId) delete payload.organizerId;
      if (!payload.referralCodeUsed) delete payload.referralCodeUsed;
      if (!payload.brideFamilyId) delete payload.brideFamilyId;
      if (!payload.groomFamilyId) delete payload.groomFamilyId;

      await weddingsApi.create(payload);
      notify('Wedding created successfully', 'success');
      setCreateOpen(false);
      setForm({
        brideName: '',
        groomName: '',
        weddingDate: '',
        weddingTime: '09:30 AM',
        venue: '',
        address: '',
        state: '',
        district: '',
        pincode: '',
        organizerId: '',
        referralCodeUsed: '',
        brideFamilyId: '',
        groomFamilyId: '',
        status: 'pending_approval',
      });
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApproval = async (id: string, nextStatus: string) => {
    try {
      await weddingsApi.approve(id, { status: nextStatus });
      notify(`Wedding status updated to ${nextStatus}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await weddingsApi.archive(archiveTarget);
      notify('Wedding archived', 'success');
      setArchiveTarget(null);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    {
      key: 'weddingCode',
      header: 'Wedding ID',
      sortable: true,
      render: (r) => (
        <Link to={`/weddings/${String(r._id)}`} className="font-semibold text-brand-700 hover:underline">
          {String(r.weddingCode)}
        </Link>
      ),
    },
    {
      key: 'couple',
      header: 'Bride & Groom',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">
            {r.brideName && r.groomName
              ? `${String(r.brideName)} & ${String(r.groomName)}`
              : String(r.honoreeName || r.eventName || 'Event')}
          </div>
          <div className="text-xs text-slate-500">
            {String(r.venue)} • {String(r.district)}, {String(r.state)}
          </div>
        </div>
      ),
    },
    {
      key: 'weddingDate',
      header: 'Date & Time',
      sortable: true,
      render: (r) => (
        <div className="text-xs">
          <div className="font-medium text-slate-900">{formatDate(String(r.weddingDate))}</div>
          <div className="text-slate-500">{String(r.weddingTime)}</div>
        </div>
      ),
    },
    {
      key: 'organizer',
      header: 'Organizer',
      render: (r) => {
        const org = r.organizerId as { fullName?: string; referralCode?: string } | null;
        return org ? (
          <div className="text-xs">
            <div className="font-medium">{org.fullName}</div>
            <div className="text-slate-500">{org.referralCode}</div>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Direct</span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={String(r.status)} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Link
            to={`/weddings/${String(r._id)}`}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
            title="Open 13-tab workspace"
          >
            <Eye className="h-4 w-4" />
          </Link>
          {hasPermission('weddings:approve') && ['approved', 'upcoming', 'ongoing'].includes(String(r.status)) && (
            <button
              onClick={() => handleApproval(String(r._id), 'completed')}
              className="px-2 py-1 rounded-lg bg-slate-800 text-white text-[11px] font-semibold hover:bg-slate-900"
              title="Complete Event & Revoke Temporary Family Access"
            >
              Complete
            </button>
          )}
          {hasPermission('weddings:approve') && r.status === 'pending_approval' ? (
            <>
              <button
                type="button"
                onClick={() => handleApproval(String(r._id), 'approved')}
                className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                title="Approve Wedding"
              >
                <CheckCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleApproval(String(r._id), 'rejected')}
                className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50"
                title="Reject Wedding"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </>
          ) : null}
          {hasPermission('weddings:delete') ? (
            <button
              type="button"
              onClick={() => setArchiveTarget(String(r._id))}
              className="p-1.5 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
              title="Archive Wedding"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Wedding Management"
        subtitle="Manage wedding registrations, approval workflows, venue metadata, and 13-tab operational workspaces"
        actions={
          hasPermission('weddings:create') ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" /> Create Wedding
            </button>
          ) : null
        }
      />

      <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search wedding ID, bride, groom, venue, district...">
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="upcoming">Upcoming</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
      </SearchFilterBar>

      <DataTable
        columns={columns}
        data={items}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Wedding">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Bride Name" required>
            <input required className={inputCls} value={form.brideName} onChange={(e) => setForm({ ...form, brideName: e.target.value })} />
          </FormField>
          <FormField label="Groom Name" required>
            <input required className={inputCls} value={form.groomName} onChange={(e) => setForm({ ...form, groomName: e.target.value })} />
          </FormField>
          <DatePickerField label="Wedding Date" required value={form.weddingDate} onChange={(v) => setForm({ ...form, weddingDate: v })} />
          <TimePickerField label="Wedding Time" required value={form.weddingTime} onChange={(v) => setForm({ ...form, weddingTime: v })} />
          <FormField label="Venue" required>
            <input required className={inputCls} value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
          </FormField>
          <FormField label="Pincode" required>
            <input required className={inputCls} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Address" required>
              <input required className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </FormField>
          </div>
          <FormField label="District" required>
            <input required className={inputCls} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
          </FormField>
          <FormField label="State" required>
            <input required className={inputCls} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          </FormField>
          <FormField label="Organizer (Optional)">
            <select className={inputCls} value={form.organizerId} onChange={(e) => setForm({ ...form, organizerId: e.target.value })}>
              <option value="">None / Direct</option>
              {organizers.map((o) => (
                <option key={String(o._id)} value={String(o._id)}>
                  {String(o.fullName)} ({String(o.referralCode)})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Referral Code Used">
            <input className={inputCls} value={form.referralCodeUsed} onChange={(e) => setForm({ ...form, referralCodeUsed: e.target.value })} placeholder="Optional referral code" />
          </FormField>
          <FormField label="Bride Family">
            <select className={inputCls} value={form.brideFamilyId} onChange={(e) => setForm({ ...form, brideFamilyId: e.target.value })}>
              <option value="">Select Bride Family</option>
              {brideFamilies.map((f) => (
                <option key={String(f._id)} value={String(f._id)}>
                  {String(f.familyCode)} — {String(f.familyHeadName)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Groom Family">
            <select className={inputCls} value={form.groomFamilyId} onChange={(e) => setForm({ ...form, groomFamilyId: e.target.value })}>
              <option value="">Select Groom Family</option>
              {groomFamilies.map((f) => (
                <option key={String(f._id)} value={String(f._id)}>
                  {String(f.familyCode)} — {String(f.familyHeadName)}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Initial Status">
            <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="pending_approval">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="upcoming">Upcoming</option>
            </select>
          </FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50">
              {saving ? 'Saving...' : 'Create Wedding'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        title="Archive Wedding"
        message="This wedding will be archived from active lists while preserving all MongoDB financial and audit records."
        confirmLabel="Archive Wedding"
        danger
      />
    </div>
  );
}
