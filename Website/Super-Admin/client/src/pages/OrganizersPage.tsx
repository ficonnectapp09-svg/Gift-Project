import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Eye, CheckCircle, XCircle, Calculator } from 'lucide-react';
import { organizersApi, financeApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatDate, formatINR } from '../utils/formatters';
import { PaginationMeta } from '../types';

export function OrganizersPage() {
  const { notify } = useToast();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [rules, setRules] = useState<Record<string, unknown>[]>([]);
  const [details, setDetails] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    companyName: '',
    email: '',
    phone: '',
    city: '',
    district: '',
    state: '',
    referralCode: '',
    commissionRuleId: '',
    kycVerified: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await organizersApi.list({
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
    if (createOpen) {
      financeApi.commissionRules().then(setRules).catch(() => {});
    }
  }, [createOpen]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { ...form };
      if (!payload.referralCode) delete payload.referralCode;
      if (!payload.commissionRuleId) delete payload.commissionRuleId;
      await organizersApi.create(payload);
      notify('Organizer registered successfully', 'success');
      setCreateOpen(false);
      setForm({ fullName: '', companyName: '', email: '', phone: '', city: '', district: '', state: '', referralCode: '', commissionRuleId: '', kycVerified: false });
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleApproval = async (id: string, approvalStatus: string) => {
    try {
      await organizersApi.approve(id, { approvalStatus });
      notify(`Organizer ${approvalStatus}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openDetails = async (id: string) => {
    try {
      const d = await organizersApi.details(id);
      setDetails(d);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleRecalc = async (weddingId: string) => {
    try {
      await organizersApi.evaluateCommission(weddingId);
      notify('Commission evaluated from active backend CommissionRule', 'success');
      if (details?.organizer) {
        void openDetails(String((details.organizer as Record<string, unknown>)._id));
      }
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'organizerCode', header: 'Code', render: (r) => <span className="font-semibold">{String(r.organizerCode)}</span> },
    {
      key: 'fullName',
      header: 'Organizer',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{String(r.fullName)}</div>
          <div className="text-xs text-slate-500">{String(r.companyName || r.email)}</div>
        </div>
      ),
    },
    { key: 'referralCode', header: 'Referral Code', render: (r) => <code className="px-2 py-0.5 bg-slate-100 rounded text-xs font-bold">{String(r.referralCode)}</code> },
    {
      key: 'rule',
      header: 'Commission Rule',
      render: (r) => {
        const rule = r.commissionRuleId as { name?: string; calculationType?: string } | null;
        return rule ? <span className="text-xs">{rule.name} ({rule.calculationType})</span> : <span className="text-xs text-slate-400">Platform Default Rule</span>;
      },
    },
    { key: 'approvalStatus', header: 'Approval', render: (r) => <StatusBadge status={String(r.approvalStatus)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => openDetails(String(r._id))} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100" title="View profile, referrals & commissions">
            <Eye className="h-4 w-4" />
          </button>
          {hasPermission('organizers:approve') && r.approvalStatus === 'pending' ? (
            <>
              <button type="button" onClick={() => handleApproval(String(r._id), 'approved')} className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50" title="Approve">
                <CheckCircle className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => handleApproval(String(r._id), 'rejected')} className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50" title="Reject">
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
        title="Organizer Management"
        subtitle="Manage event organizer profiles, approvals, unique referral codes, referred weddings, and configurable commissions"
        actions={
          hasPermission('organizers:create') ? (
            <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
              <Plus className="h-4 w-4" /> Register Organizer
            </button>
          ) : null
        }
      />

      <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search organizer name, email, phone, referral code...">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="all">All Approval Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </SearchFilterBar>

      <DataTable columns={columns} data={items} loading={loading} pagination={pagination} onPageChange={setPage} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Register Event Organizer">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Full Name" required><input required className={inputCls} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></FormField>
          <FormField label="Company Name"><input className={inputCls} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></FormField>
          <FormField label="Email" required><input type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Phone" required><input required className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
          <FormField label="City"><input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></FormField>
          <FormField label="State"><input className={inputCls} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></FormField>
          <FormField label="Custom Referral Code (Optional)"><input className={inputCls} value={form.referralCode} onChange={(e) => setForm({ ...form, referralCode: e.target.value })} placeholder="Auto-generated if blank" /></FormField>
          <FormField label="Commission Rule">
            <select className={inputCls} value={form.commissionRuleId} onChange={(e) => setForm({ ...form, commissionRuleId: e.target.value })}>
              <option value="">Use Default Active Rule</option>
              {rules.map((rule) => (
                <option key={String(rule._id)} value={String(rule._id)}>{String(rule.name)} ({String(rule.calculationType)})</option>
              ))}
            </select>
          </FormField>
          <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={form.kycVerified} onChange={(e) => setForm({ ...form, kycVerified: e.target.checked })} />
            KYC Documents Verified
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 disabled:opacity-50">{saving ? 'Saving...' : 'Register Organizer'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(details)} onClose={() => setDetails(null)} title="Organizer Profile, Referrals & Commissions" maxWidthClass="max-w-4xl">
        {details ? (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div><span className="text-xs text-slate-500 block">Organizer</span><strong>{String((details.organizer as Record<string, unknown>).fullName)}</strong></div>
              <div><span className="text-xs text-slate-500 block">Referral Code</span><strong>{String((details.organizer as Record<string, unknown>).referralCode)}</strong></div>
              <div><span className="text-xs text-slate-500 block">Approval</span><StatusBadge status={String((details.organizer as Record<string, unknown>).approvalStatus)} /></div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Referred Weddings ({(details.referredWeddings as unknown[])?.length || 0})</h4>
              <div className="space-y-2">
                {((details.referredWeddings as Record<string, unknown>[]) || []).map((w) => (
                  <div key={String(w._id)} className="flex flex-wrap items-center justify-between gap-2 p-3 border border-slate-200 rounded-lg text-xs">
                    <div className="min-w-0">
                      <strong>{String(w.weddingCode)}</strong> — {String(w.brideName)} & {String(w.groomName)} ({formatDate(String(w.weddingDate))})
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={String(w.status)} />
                      {hasPermission('organizers:commission') ? (
                        <button type="button" onClick={() => handleRecalc(String(w._id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium">
                          <Calculator className="h-3.5 w-3.5" /> Evaluate Commission
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Commission History</h4>
              <div className="space-y-2">
                {((details.commissions as Record<string, unknown>[]) || []).map((c) => (
                  <div key={String(c._id)} className="flex flex-wrap items-center justify-between gap-2 p-3 border border-slate-200 rounded-lg text-xs">
                    <div className="min-w-0">
                      <strong>{String(c.commissionCode)}</strong> • Rule: {String((c.ruleSnapshot as Record<string, unknown>)?.name)} • Basis: {formatINR(Number(c.basisAmount))}
                    </div>
                    <div className="flex items-center gap-2">
                      <strong className="text-emerald-700">{formatINR(Number(c.calculatedAmount))}</strong>
                      <StatusBadge status={String(c.eligibilityStatus)} />
                      <StatusBadge status={String(c.settlementStatus)} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
