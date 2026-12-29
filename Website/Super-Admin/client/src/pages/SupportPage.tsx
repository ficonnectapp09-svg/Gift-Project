import React, { useCallback, useEffect, useState } from 'react';
import { Plus, MessageSquare } from 'lucide-react';
import { adminOpsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';

export function SupportPage() {
  const { notify } = useToast();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);

  const [form, setForm] = useState({ subject: '', description: '', requesterName: '', requesterEmail: '', category: 'other', priority: 'medium' });
  const [updateForm, setUpdateForm] = useState({ status: 'in_progress', internalNote: '', resolutionSummary: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminOpsApi.tickets({ limit: 50, search: search || undefined });
      setItems(res.items || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminOpsApi.createTicket(form);
      notify('Support ticket logged', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await adminOpsApi.updateTicket(String(selected._id), updateForm);
      notify('Support ticket updated', 'success');
      setSelected(null);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'ticketNumber', header: 'Ticket #', render: (r) => <span className="font-semibold">{String(r.ticketNumber)}</span> },
    { key: 'subject', header: 'Subject & Requester', render: (r) => <div><div className="font-semibold">{String(r.subject)}</div><div className="text-xs text-slate-500">{String(r.requesterName)} ({String(r.requesterEmail)})</div></div> },
    { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={String(r.priority)} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={String(r.status)} /> },
    {
      key: 'actions',
      header: 'Manage',
      render: (r) => (
        <button
          type="button"
          onClick={() => {
            setSelected(r);
            setUpdateForm({ status: String(r.status), internalNote: '', resolutionSummary: String(r.resolutionSummary || '') });
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50"
        >
          <MessageSquare className="h-3.5 w-3.5" /> Manage
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Support Management"
        subtitle="Manage escalations, internal support notes, ticket priorities, assignments, and resolution history"
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
            <Plus className="h-4 w-4" /> New Ticket
          </button>
        }
      />

      <SearchFilterBar search={search} onSearchChange={setSearch} placeholder="Search ticket number, subject, requester..." />
      <DataTable columns={columns} data={items} loading={loading} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Support Ticket">
        <form onSubmit={handleCreate} className="space-y-3">
          <FormField label="Subject" required><input required className={inputCls} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></FormField>
          <FormField label="Description" required><textarea rows={3} required className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></FormField>
          <FormField label="Requester Name" required><input required className={inputCls} value={form.requesterName} onChange={(e) => setForm({ ...form, requesterName: e.target.value })} /></FormField>
          <FormField label="Requester Email" required><input type="email" required className={inputCls} value={form.requesterEmail} onChange={(e) => setForm({ ...form, requesterEmail: e.target.value })} /></FormField>
          <FormField label="Priority">
            <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Manage Ticket ${String(selected?.ticketNumber || '')}`}>
        {selected ? (
          <form onSubmit={handleUpdate} className="space-y-3">
            <p className="text-xs bg-slate-50 p-3 rounded border">{String(selected.description)}</p>
            <FormField label="Status">
              <select className={inputCls} value={updateForm.status} onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="escalated">Escalated</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </FormField>
            <FormField label="Add Internal Note"><input className={inputCls} value={updateForm.internalNote} onChange={(e) => setUpdateForm({ ...updateForm, internalNote: e.target.value })} /></FormField>
            <FormField label="Resolution Summary"><textarea rows={2} className={inputCls} value={updateForm.resolutionSummary} onChange={(e) => setUpdateForm({ ...updateForm, resolutionSummary: e.target.value })} /></FormField>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Save Update</button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
