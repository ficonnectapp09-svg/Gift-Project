import React, { useCallback, useEffect, useState } from 'react';
import { Plus, CheckCircle, FileBarChart, Link2 } from 'lucide-react';
import { collectionExecutivesApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatDate, formatINR } from '../utils/formatters';
import { DatePickerField } from '../components/common/DateTimePickers';

export function CollectionExecutivesPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'executives' | 'assignments'>('executives');
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [dailyReport, setDailyReport] = useState<Record<string, unknown> | null>(null);
  const [executivesList, setExecutivesList] = useState<Record<string, unknown>[]>([]);
  const [weddingsList, setWeddingsList] = useState<Record<string, unknown>[]>([]);

  const [execForm, setExecForm] = useState({ fullName: '', email: '', phone: '', city: '', state: '', isVerified: true });
  const [assignForm, setAssignForm] = useState({
    executiveId: '',
    weddingId: '',
    familySideAccess: 'bride',
    counterLabel: 'Main Hall Desk',
    shiftDate: new Date().toISOString().slice(0, 10),
    permissions: { canScanQr: true, canRecordCash: true, canIssueCards: false },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'executives') {
        const res = await collectionExecutivesApi.list({ limit: 50 });
        setItems(res.items || []);
      } else {
        const res = await collectionExecutivesApi.assignments({ limit: 50 });
        setItems(res.items || []);
      }
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateExec = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await collectionExecutivesApi.create(execForm);
      notify('Collection executive created', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openAssignModal = async () => {
    setAssignOpen(true);
    const [ex, w] = await Promise.all([
      collectionExecutivesApi.list({ limit: 100 }),
      weddingsApi.list({ limit: 100 }),
    ]);
    setExecutivesList(ex.items || []);
    setWeddingsList(w.items || []);
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await collectionExecutivesApi.assign(assignForm);
      notify('Executive assigned to wedding with side permissions', 'success');
      setAssignOpen(false);
      setTab('assignments');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleAck = async (assignment: Record<string, unknown>) => {
    const amountStr = window.prompt('Enter acknowledged cash amount submitted (INR):', String(assignment.cashSubmittedAmount || 0));
    if (amountStr === null) return;
    try {
      await collectionExecutivesApi.acknowledge(String(assignment._id), {
        cashSubmittedAmount: Number(amountStr),
        acknowledgementStatus: 'acknowledged',
      });
      notify('Cash submission acknowledged', 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openDailyReport = async (id: string) => {
    try {
      setDailyReport(await collectionExecutivesApi.dailyReport(id));
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const execColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'executiveCode', header: 'Code', render: (r) => <span className="font-semibold">{String(r.executiveCode)}</span> },
    { key: 'fullName', header: 'Executive', render: (r) => <div><div className="font-semibold">{String(r.fullName)}</div><div className="text-xs text-slate-500">{String(r.phone)} • {String(r.email)}</div></div> },
    { key: 'cash', header: 'Cash Collected / Acknowledged', render: (r) => <div className="text-xs"><strong>{formatINR(Number(r.totalCashCollected))}</strong> / {formatINR(Number(r.totalCashAcknowledged))}</div> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={String(r.status)} /> },
    {
      key: 'report',
      header: 'Daily Report',
      render: (r) => (
        <button type="button" onClick={() => openDailyReport(String(r._id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50">
          <FileBarChart className="h-3.5 w-3.5" /> Activity & Cash
        </button>
      ),
    },
  ];

  const assignColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'assignmentCode', header: 'Code', render: (r) => String(r.assignmentCode) },
    { key: 'executive', header: 'Executive', render: (r) => (r.executiveId as { fullName?: string } | null)?.fullName || '-' },
    { key: 'wedding', header: 'Wedding', render: (r) => (r.weddingId as { weddingCode?: string } | null)?.weddingCode || '-' },
    { key: 'familySideAccess', header: 'Side Access', render: (r) => <StatusBadge status={String(r.familySideAccess)} /> },
    { key: 'shiftDate', header: 'Shift Date', render: (r) => formatDate(String(r.shiftDate)) },
    { key: 'acknowledgementStatus', header: 'Cash Ack', render: (r) => <StatusBadge status={String(r.acknowledgementStatus)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.acknowledgementStatus !== 'acknowledged' ? (
          <button type="button" onClick={() => handleAck(r)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium">
            <CheckCircle className="h-3.5 w-3.5" /> Acknowledge Cash
          </button>
        ) : (
          <span className="text-xs text-slate-500">{formatINR(Number(r.cashSubmittedAmount))}</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Collection Executive Management"
        subtitle="Manage field collection executives, wedding & family-side permissions, QR scan logs, cash acknowledgements, and daily reports"
        actions={
          <div className="flex items-center gap-2">
            <button type="button" onClick={openAssignModal} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">
              <Link2 className="h-4 w-4" /> Assign to Wedding
            </button>
            <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
              <Plus className="h-4 w-4" /> Add Executive
            </button>
          </div>
        }
      />

      <div className="flex gap-2 mb-4">
        <button type="button" onClick={() => setTab('executives')} className={`px-4 py-2 rounded-lg text-xs font-semibold ${tab === 'executives' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Collection Executives
        </button>
        <button type="button" onClick={() => setTab('assignments')} className={`px-4 py-2 rounded-lg text-xs font-semibold ${tab === 'assignments' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Wedding Assignments & Cash Ack
        </button>
      </div>

      <DataTable columns={tab === 'executives' ? execColumns : assignColumns} data={items} loading={loading} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Collection Executive" maxWidthClass="max-w-lg">
        <form onSubmit={handleCreateExec} className="space-y-3">
          <FormField label="Full Name" required><input required className={inputCls} value={execForm.fullName} onChange={(e) => setExecForm({ ...execForm, fullName: e.target.value })} /></FormField>
          <FormField label="Email" required><input type="email" required className={inputCls} value={execForm.email} onChange={(e) => setExecForm({ ...execForm, email: e.target.value })} /></FormField>
          <FormField label="Phone" required><input required className={inputCls} value={execForm.phone} onChange={(e) => setExecForm({ ...execForm, phone: e.target.value })} /></FormField>
          <FormField label="City"><input className={inputCls} value={execForm.city} onChange={(e) => setExecForm({ ...execForm, city: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign Executive to Wedding & Family Side" maxWidthClass="max-w-lg">
        <form onSubmit={handleAssign} className="space-y-3">
          <FormField label="Collection Executive" required>
            <select required className={inputCls} value={assignForm.executiveId} onChange={(e) => setAssignForm({ ...assignForm, executiveId: e.target.value })}>
              <option value="">Select Executive...</option>
              {executivesList.map((ex) => <option key={String(ex._id)} value={String(ex._id)}>{String(ex.executiveCode)} — {String(ex.fullName)}</option>)}
            </select>
          </FormField>
          <FormField label="Wedding" required>
            <select required className={inputCls} value={assignForm.weddingId} onChange={(e) => setAssignForm({ ...assignForm, weddingId: e.target.value })}>
              <option value="">Select Wedding...</option>
              {weddingsList.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
            </select>
          </FormField>
          <FormField label="Family-Side Access" required>
            <select className={inputCls} value={assignForm.familySideAccess} onChange={(e) => setAssignForm({ ...assignForm, familySideAccess: e.target.value })}>
              <option value="bride">Bride Family Side Only</option>
              <option value="groom">Groom Family Side Only</option>
              <option value="both">Both Sides</option>
            </select>
          </FormField>
          <DatePickerField label="Shift Date" required value={assignForm.shiftDate} onChange={(v) => setAssignForm({ ...assignForm, shiftDate: v })} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Assign</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(dailyReport)} onClose={() => setDailyReport(null)} title="Executive Activity & Daily Cash Report" maxWidthClass="max-w-3xl">
        <pre className="text-xs bg-slate-50 p-4 rounded-lg border border-slate-200 overflow-x-auto max-h-96">
          {JSON.stringify(dailyReport, null, 2)}
        </pre>
      </Modal>
    </div>
  );
}
