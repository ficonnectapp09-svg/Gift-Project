import React, { useCallback, useEffect, useState } from 'react';
import { Send, Check } from 'lucide-react';
import { adminOpsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatDateTime } from '../utils/formatters';

export function NotificationsPage() {
  const { notify } = useToast();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ channel: 'in_app', recipientEmail: '', recipientPhone: '', title: '', message: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminOpsApi.notifications({ limit: 50 });
      setItems(res.items || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminOpsApi.sendNotification(form);
      notify(`Notification processed (status: ${res.deliveryStatus})`, res.deliveryStatus === 'failed' ? 'warning' : 'success');
      setOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await adminOpsApi.markRead(id);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const columns: TableColumn<Record<string, unknown>>[] = [
    { key: 'notificationCode', header: 'Code', render: (r) => <span className="font-semibold text-xs">{String(r.notificationCode)}</span> },
    { key: 'channel', header: 'Channel', render: (r) => <span className="uppercase text-xs font-bold">{String(r.channel)}</span> },
    {
      key: 'title',
      header: 'Title & Message',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{String(r.title)}</div>
          <div className="text-xs text-slate-500">{String(r.message)}</div>
          {r.failureReason ? <div className="text-[11px] text-rose-600 mt-0.5">{String(r.failureReason)}</div> : null}
        </div>
      ),
    },
    { key: 'deliveryStatus', header: 'Delivery', render: (r) => <StatusBadge status={String(r.deliveryStatus)} /> },
    { key: 'createdAt', header: 'Sent At', render: (r) => <span className="text-xs">{formatDateTime(String(r.createdAt))}</span> },
    {
      key: 'read',
      header: 'Read',
      render: (r) =>
        !r.isRead ? (
          <button type="button" onClick={() => handleMarkRead(String(r._id))} className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50">
            <Check className="h-3.5 w-3.5" /> Mark Read
          </button>
        ) : (
          <span className="text-xs text-slate-400">Read</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Track notification delivery across In-App, Email, SMS, and WhatsApp provider adapters"
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
            <Send className="h-4 w-4" /> Send Notification
          </button>
        }
      />

      <DataTable columns={columns} data={items} loading={loading} />

      <Modal open={open} onClose={() => setOpen(false)} title="Send Platform Notification" maxWidthClass="max-w-lg">
        <form onSubmit={handleSend} className="space-y-3">
          <FormField label="Channel">
            <select className={inputCls} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              <option value="in_app">In-App Notification</option>
              <option value="email">Email (Configured SMTP)</option>
              <option value="sms">SMS (Configured Gateway)</option>
              <option value="whatsapp">WhatsApp (Configured Cloud API)</option>
            </select>
          </FormField>
          {form.channel === 'email' ? <FormField label="Recipient Email"><input type="email" className={inputCls} value={form.recipientEmail} onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })} /></FormField> : null}
          {form.channel === 'sms' || form.channel === 'whatsapp' ? <FormField label="Recipient Phone"><input className={inputCls} value={form.recipientPhone} onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })} /></FormField> : null}
          <FormField label="Title" required><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <FormField label="Message" required><textarea rows={3} required className={inputCls} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Send</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
