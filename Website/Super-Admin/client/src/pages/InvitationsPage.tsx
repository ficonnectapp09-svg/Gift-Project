import React, { useCallback, useEffect, useState } from 'react';
import { Plus, CheckCircle, Upload, Send, Clock } from 'lucide-react';
import { invitationsApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';

export function InvitationsPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'invitations' | 'orders' | 'dispatches'>('invitations');
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [uploadTarget, setUploadTarget] = useState<string | null>(null);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ weddingId: '', title: '', channelType: 'hybrid', templateName: 'Traditional Lotus', eventMessage: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'invitations') setItems((await invitationsApi.list({ limit: 50 })).items || []);
      else if (tab === 'orders') setItems((await invitationsApi.orders({ limit: 50 })).items || []);
      else setItems((await invitationsApi.dispatches({ limit: 50 })).items || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await invitationsApi.create(form);
      notify('Invitation created with 7d/4d/1d/0d reminder schedule', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleApproveDesign = async (id: string) => {
    try {
      await invitationsApi.reviewDesign(id, { designStatus: 'approved' });
      notify('Invitation design approved', 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleBulkCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTarget) return;
    try {
      const res = await invitationsApi.uploadBulkCsv(uploadTarget, file, 'bride');
      notify(`Uploaded ${res.importedCount} dispatch addresses from CSV`, 'success');
      setUploadTarget(null);
      setTab('dispatches');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleProcessReminders = async () => {
    try {
      const res = await invitationsApi.processReminders();
      notify(`Processed scheduled wedding reminders (${res.length} batches)`, 'info');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const invitationColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'invitationCode', header: 'Code', render: (r) => <span className="font-semibold">{String(r.invitationCode)}</span> },
    { key: 'title', header: 'Title & Template', render: (r) => <div><div className="font-semibold">{String(r.title)}</div><div className="text-xs text-slate-500">{String(r.templateName)} • {String(r.channelType)}</div></div> },
    { key: 'designStatus', header: 'Design Approval', render: (r) => <StatusBadge status={String(r.designStatus)} /> },
    {
      key: 'reminders',
      header: 'Reminders',
      render: (r) => {
        const sched = r.reminderSchedule as { daysBefore?: number[] } | undefined;
        return <span className="text-xs">{(sched?.daysBefore || []).map((d) => `${d}d`).join(', ')}</span>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {r.designStatus !== 'approved' ? (
            <button type="button" onClick={() => handleApproveDesign(String(r._id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium">
              <CheckCircle className="h-3.5 w-3.5" /> Approve
            </button>
          ) : null}
          <button type="button" onClick={() => setUploadTarget(String(r._id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" /> Bulk CSV
          </button>
        </div>
      ),
    },
  ];

  const orderColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'orderCode', header: 'Order Code', render: (r) => String(r.orderCode) },
    { key: 'printQuantity', header: 'Print Qty', render: (r) => Number(r.printQuantity) },
    { key: 'printStatus', header: 'Print Status', render: (r) => <StatusBadge status={String(r.printStatus)} /> },
    { key: 'courierPartner', header: 'Courier', render: (r) => String(r.courierPartner || '-') },
  ];

  const dispatchColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'dispatchCode', header: 'Dispatch Code', render: (r) => String(r.dispatchCode) },
    { key: 'recipientName', header: 'Recipient', render: (r) => String(r.recipientName) },
    { key: 'dispatchType', header: 'Type', render: (r) => String(r.dispatchType).replace(/_/g, ' ') },
    { key: 'channel', header: 'Channel', render: (r) => String(r.channel) },
    { key: 'deliveryStatus', header: 'Delivery / RSVP', render: (r) => <StatusBadge status={String(r.deliveryStatus)} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Invitation Management"
        subtitle="Manage digital/physical templates, design approvals, print orders, bulk CSV addresses, courier tracking, and 7d/4d/1d/0d reminders"
        actions={
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleProcessReminders} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">
              <Clock className="h-4 w-4" /> Run Reminder Schedule
            </button>
            <button
              type="button"
              onClick={() => {
                setCreateOpen(true);
                weddingsApi.list({ limit: 100 }).then((r) => setWeddings(r.items || [])).catch(() => {});
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" /> Create Invitation
            </button>
          </div>
        }
      />

      <div className="flex gap-2 mb-4">
        {(['invitations', 'orders', 'dispatches'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${tab === t ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t}
          </button>
        ))}
      </div>

      <DataTable columns={tab === 'invitations' ? invitationColumns : tab === 'orders' ? orderColumns : dispatchColumns} data={items} loading={loading} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Wedding Invitation">
        <form onSubmit={handleCreate} className="space-y-3">
          <FormField label="Wedding" required>
            <select required className={inputCls} value={form.weddingId} onChange={(e) => setForm({ ...form, weddingId: e.target.value })}>
              <option value="">Select Wedding...</option>
              {weddings.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
            </select>
          </FormField>
          <FormField label="Title" required><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <FormField label="Channel Type">
            <select className={inputCls} value={form.channelType} onChange={(e) => setForm({ ...form, channelType: e.target.value })}>
              <option value="hybrid">Hybrid (Digital + Physical)</option>
              <option value="digital">Digital Only</option>
              <option value="physical">Physical Print</option>
            </select>
          </FormField>
          <FormField label="Template Name" required><input required className={inputCls} value={form.templateName} onChange={(e) => setForm({ ...form, templateName: e.target.value })} /></FormField>
          <FormField label="Invitation Message"><textarea rows={3} className={inputCls} value={form.eventMessage} onChange={(e) => setForm({ ...form, eventMessage: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Save Invitation</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(uploadTarget)} onClose={() => setUploadTarget(null)} title="Upload Bulk Guest Addresses (CSV)" maxWidthClass="max-w-md">
        <p className="text-xs text-slate-600 mb-3">Upload a CSV file with headers: <code>recipientName,phone,email,address,familySide,courierName</code>.</p>
        <input type="file" accept=".csv" onChange={handleBulkCsv} className="block w-full text-sm text-slate-600" />
      </Modal>
    </div>
  );
}
