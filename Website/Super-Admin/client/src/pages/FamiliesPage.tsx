import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, CheckCircle, XCircle, Link2 } from 'lucide-react';
import { brideFamiliesApi, groomFamiliesApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatINR } from '../utils/formatters';
import { FamilySide, PaginationMeta } from '../types';

export function FamiliesPage({ side }: { side: FamilySide }) {
  const api = side === 'bride' ? brideFamiliesApi : groomFamiliesApi;
  const permPrefix = side === 'bride' ? 'bride_families' : 'groom_families';
  const sideLabel = side === 'bride' ? 'Bride Family' : 'Groom Family';

  const { notify } = useToast();
  const { hasPermission } = useAuth();

  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<string | null>(null);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [selectedWeddingId, setSelectedWeddingId] = useState('');
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    familyHeadName: '',
    contactPersonName: '',
    email: '',
    phone: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list({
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
  }, [api, page, search, status, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.create(form);
      notify(`${sideLabel} account created`, 'success');
      setCreateOpen(false);
      setForm({ familyHeadName: '', contactPersonName: '', email: '', phone: '', city: '', district: '', state: '', pincode: '' });
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (id: string, approvalStatus: string) => {
    try {
      await api.approve(id, { approvalStatus });
      notify(`${sideLabel} ${approvalStatus}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openAssign = async (familyId: string) => {
    setAssignTarget(familyId);
    try {
      const w = await weddingsApi.list({ limit: 100 });
      setWeddings(w.items || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleAssignWedding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTarget || !selectedWeddingId) return;
    try {
      await api.assignWedding(assignTarget, selectedWeddingId);
      notify(`Wedding assigned to ${sideLabel}`, 'success');
      setAssignTarget(null);
      setSelectedWeddingId('');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openProfile = async (id: string) => {
    try {
      const data = await api.details(id);
      setProfile(data);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'familyCode', header: 'Family ID', render: (r) => <span className="font-semibold">{String(r.familyCode)}</span> },
    {
      key: 'familyHeadName',
      header: `${sideLabel} Details`,
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{String(r.familyHeadName)}</div>
          <div className="text-xs text-slate-500">Contact: {String(r.contactPersonName)} • {String(r.phone)}</div>
        </div>
      ),
    },
    { key: 'side', header: 'Side Isolation', render: () => <StatusBadge status={side} label={`${sideLabel} Side`} /> },
    {
      key: 'weddings',
      header: 'Assigned Weddings',
      render: (r) => (
        <span className="text-xs font-medium">{((r.assignedWeddings as unknown[]) || []).length} wedding(s)</span>
      ),
    },
    { key: 'approvalStatus', header: 'Approval', render: (r) => <StatusBadge status={String(r.approvalStatus)} /> },
    { key: 'accountStatus', header: 'Account', render: (r) => <StatusBadge status={String(r.accountStatus)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => openProfile(String(r._id))} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100" title="View isolated family profile">
            <Eye className="h-4 w-4" />
          </button>
          {hasPermission(`${permPrefix}:update`) ? (
            <button type="button" onClick={() => openAssign(String(r._id))} className="p-1.5 rounded-lg border border-slate-200 text-indigo-600 hover:bg-indigo-50" title="Assign wedding">
              <Link2 className="h-4 w-4" />
            </button>
          ) : null}
          {hasPermission(`${permPrefix}:approve`) && r.approvalStatus === 'pending' ? (
            <>
              <button type="button" onClick={() => handleApprove(String(r._id), 'approved')} className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50" title="Approve">
                <CheckCircle className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => handleApprove(String(r._id), 'rejected')} className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50" title="Reject">
                <XCircle className="h-4 w-4" />
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={`${sideLabel} Management`}
        subtitle={`Strictly isolated ${side}-side family accounts, wedding assignments, guests, Moi contributions, sponsorships, and settlements`}
        actions={
          hasPermission(`${permPrefix}:create`) ? (
            <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
              <Plus className="h-4 w-4" /> Create {sideLabel}
            </button>
          ) : null
        }
      />

      <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder={`Search ${sideLabel.toLowerCase()} head, contact, email, phone...`}>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="all">All Approval Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </SearchFilterBar>

      <DataTable columns={columns} data={items} loading={loading} pagination={pagination} onPageChange={setPage} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={`Create ${sideLabel} Account`}>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Family Head Name" required><input required className={inputCls} value={form.familyHeadName} onChange={(e) => setForm({ ...form, familyHeadName: e.target.value })} /></FormField>
          <FormField label="Contact Person Name" required><input required className={inputCls} value={form.contactPersonName} onChange={(e) => setForm({ ...form, contactPersonName: e.target.value })} /></FormField>
          <FormField label="Email" required><input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Phone" required><input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="City"><input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></FormField>
          <FormField label="District"><input className={inputCls} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} /></FormField>
          <FormField label="State"><input className={inputCls} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></FormField>
          <FormField label="Pincode"><input className={inputCls} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} /></FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50">{saving ? 'Saving...' : `Save ${sideLabel}`}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assignTarget)} onClose={() => setAssignTarget(null)} title={`Assign Wedding to ${sideLabel}`} maxWidthClass="max-w-md">
        <form onSubmit={handleAssignWedding} className="space-y-4">
          <FormField label="Select Wedding" required>
            <select required className={inputCls} value={selectedWeddingId} onChange={(e) => setSelectedWeddingId(e.target.value)}>
              <option value="">Choose wedding...</option>
              {weddings.map((w) => (
                <option key={String(w._id)} value={String(w._id)}>
                  {String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}
                </option>
              ))}
            </select>
          </FormField>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Assign</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(profile)} onClose={() => setProfile(null)} title={`${sideLabel} Isolated Profile`} maxWidthClass="max-w-4xl">
        {profile ? (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div><span className="text-slate-500 block">Guests ({side})</span><strong className="text-base">{(profile.guests as unknown[])?.length || 0}</strong></div>
              <div><span className="text-slate-500 block">Moi Contributions</span><strong className="text-base">{formatINR(((profile.moiContributions as { amount: number }[]) || []).reduce((s, c) => s + c.amount, 0))}</strong></div>
              <div><span className="text-slate-500 block">Gift Registries</span><strong className="text-base">{(profile.giftRegistries as unknown[])?.length || 0}</strong></div>
              <div><span className="text-slate-500 block">Settlement Payouts</span><strong className="text-base">{(profile.settlementRecords as unknown[])?.length || 0}</strong></div>
            </div>
            <pre className="bg-slate-50 p-3 rounded-lg border border-slate-200 overflow-x-auto max-h-96">
              {JSON.stringify(profile, null, 2)}
            </pre>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
