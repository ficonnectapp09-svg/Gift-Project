import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Download, CheckSquare } from 'lucide-react';
import { moiTransactionsApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { downloadBlob, formatDateTime, formatINR } from '../utils/formatters';
import { PaginationMeta } from '../types';

export function MoiTransactionsPage() {
  const { notify } = useToast();
  const { hasPermission } = useAuth();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [familySide, setFamilySide] = useState('both');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    weddingId: '',
    familySide: 'bride',
    contributorName: '',
    contributorPhone: '',
    amount: 1001,
    category: 'cash',
    paymentMethod: 'cash_moi',
    providerReference: '',
    transactionStatus: 'completed',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await moiTransactionsApi.list({
        page,
        limit: 15,
        search: search || undefined,
        category: category !== 'all' ? category : undefined,
        familySide: familySide !== 'both' ? familySide : undefined,
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, category, familySide, notify]);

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
      await moiTransactionsApi.create(form);
      notify('Moi transaction recorded and posted to ledger', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const markReconciled = async (id: string) => {
    try {
      await moiTransactionsApi.updateMeta(id, { reconciliationStatus: 'matched', acknowledgedByFamily: true });
      notify('Transaction marked reconciled & acknowledged', 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleExport = async () => {
    try {
      const blob = await moiTransactionsApi.exportCsv({ familySide });
      downloadBlob(blob, 'moi-transactions.csv');
      notify('Moi transactions exported', 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'transactionId', header: 'Transaction ID', render: (r) => <span className="font-semibold text-xs">{String(r.transactionId)}</span> },
    {
      key: 'wedding',
      header: 'Wedding & Side',
      render: (r) => {
        const w = r.weddingId as { weddingCode?: string } | null;
        return (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium">{w?.weddingCode || '-'}</span>
            <StatusBadge status={String(r.familySide)} />
          </div>
        );
      },
    },
    {
      key: 'contributor',
      header: 'Contributor',
      render: (r) => (
        <div>
          <div className="font-medium text-slate-900">{String(r.contributorName)}</div>
          <div className="text-xs text-slate-500">{String(r.category)} • {String(r.paymentMethod).replace(/_/g, ' ')}</div>
        </div>
      ),
    },
    { key: 'amount', header: 'Amount', sortable: true, render: (r) => <span className="font-bold text-slate-900">{formatINR(Number(r.amount))}</span> },
    { key: 'transactionStatus', header: 'Status', render: (r) => <StatusBadge status={String(r.transactionStatus)} /> },
    { key: 'reconciliationStatus', header: 'Reconciliation', render: (r) => <StatusBadge status={String(r.reconciliationStatus)} /> },
    { key: 'transactedAt', header: 'Timestamp', render: (r) => <span className="text-xs">{formatDateTime(String(r.transactedAt))}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        hasPermission('moi_transactions:reconcile') && r.reconciliationStatus !== 'matched' ? (
          <button
            type="button"
            onClick={() => markReconciled(String(r._id))}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 text-emerald-700 text-xs hover:bg-emerald-50"
          >
            <CheckSquare className="h-3.5 w-3.5" /> Match
          </button>
        ) : (
          <span className="text-xs text-slate-400">Locked</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Moi Transactions"
        subtitle="Track digital, QR, physical, and cash Moi contributions with immutable completed-transaction safeguards"
        actions={
          <div className="flex items-center gap-2">
            {hasPermission('moi_transactions:export') ? (
              <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">
                <Download className="h-4 w-4" /> Export CSV
              </button>
            ) : null}
            {hasPermission('moi_transactions:create') ? (
              <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
                <Plus className="h-4 w-4" /> Record Moi Transaction
              </button>
            ) : null}
          </div>
        }
      />

      <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search transaction ID, contributor, provider reference...">
        <select value={familySide} onChange={(e) => { setFamilySide(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="both">Both Sides</option>
          <option value="bride">Bride Side</option>
          <option value="groom">Groom Side</option>
        </select>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
          <option value="all">All Categories</option>
          <option value="digital">Digital</option>
          <option value="qr">QR Payment</option>
          <option value="cash">Cash</option>
          <option value="physical">Physical</option>
          <option value="other">Other</option>
        </select>
      </SearchFilterBar>

      <DataTable columns={columns} data={items} loading={loading} pagination={pagination} onPageChange={setPage} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Record Moi Transaction">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Wedding" required>
            <select required className={inputCls} value={form.weddingId} onChange={(e) => setForm({ ...form, weddingId: e.target.value })}>
              <option value="">Select Wedding...</option>
              {weddings.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
            </select>
          </FormField>
          <FormField label="Family Side" required>
            <select required className={inputCls} value={form.familySide} onChange={(e) => setForm({ ...form, familySide: e.target.value })}>
              <option value="bride">Bride Side</option>
              <option value="groom">Groom Side</option>
            </select>
          </FormField>
          <FormField label="Contributor Name" required><input required className={inputCls} value={form.contributorName} onChange={(e) => setForm({ ...form, contributorName: e.target.value })} /></FormField>
          <FormField label="Amount (INR)" required><input type="number" min={1} required className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></FormField>
          <FormField label="Category" required>
            <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="cash">Cash Moi</option>
              <option value="digital">Digital Moi</option>
              <option value="qr">QR Payment</option>
              <option value="physical">Physical Moi</option>
              <option value="other">Other Approved</option>
            </select>
          </FormField>
          <FormField label="Payment Method" required>
            <select className={inputCls} value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
              <option value="cash_moi">Cash Moi</option>
              <option value="digital_upi">Digital UPI</option>
              <option value="digital_card">Card</option>
              <option value="digital_netbanking">Netbanking</option>
              <option value="qr_payment">QR Payment</option>
              <option value="physical_moi">Physical Moi</option>
              <option value="other_approved">Other Approved</option>
            </select>
          </FormField>
          <FormField label="Provider Reference"><input className={inputCls} value={form.providerReference} onChange={(e) => setForm({ ...form, providerReference: e.target.value })} /></FormField>
          <FormField label="Status">
            <select className={inputCls} value={form.transactionStatus} onChange={(e) => setForm({ ...form, transactionStatus: e.target.value })}>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>
          </FormField>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">{saving ? 'Recording...' : 'Save Transaction'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
