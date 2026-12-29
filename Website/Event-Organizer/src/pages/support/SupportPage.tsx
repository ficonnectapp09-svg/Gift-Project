import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Send } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/formatters';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ErrorState } from '../../components/common/FeedbackStates';

export function SupportPage() {
  const { showToast } = useToast();
  const [result, setResult] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    description: '',
    category: 'other',
    priority: 'medium',
  });
  const [submitting, setSubmitting] = useState(false);

  const [selected, setSelected] = useState<any>(null);
  const [replyNote, setReplyNote] = useState('');

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.listSupportTickets({
        page,
        limit: 10,
        status,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadTickets();
    }, 250);
    return () => clearTimeout(t);
  }, [loadTickets]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await organizerApi.createSupportTicket(ticketForm);
      showToast('Support ticket created', 'success');
      setCreateOpen(false);
      setTicketForm({ subject: '', description: '', category: 'other', priority: 'medium' });
      void loadTickets();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyNote.trim()) return;
    try {
      const updated = await organizerApi.replySupportTicket(selected._id, replyNote);
      setSelected(updated);
      setReplyNote('');
      showToast('Reply added to ticket', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'number',
      header: 'Ticket #',
      render: (t) => <span className="font-mono text-xs font-semibold text-slate-900">{t.ticketNumber}</span>,
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (t) => (
        <div>
          <p className="font-semibold text-slate-900 text-xs">{t.subject}</p>
          <p className="text-[11px] text-slate-500 capitalize">{t.category?.replace(/_/g, ' ')}</p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (t) => <StatusBadge status={t.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (t) => <StatusBadge status={t.status} />,
    },
    {
      key: 'date',
      header: 'Created',
      render: (t) => <span className="text-xs">{formatDateTime(t.createdAt)}</span>,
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
              placeholder="Search ticket # or subject..."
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
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="escalated">Escalated</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Support Ticket
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadTickets} />
      ) : (
        <DataTable
          columns={columns}
          data={result.items}
          loading={loading}
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          onPageChange={setPage}
          onRowClick={(t) => setSelected(t)}
          emptyTitle="No support tickets"
          emptyDescription="Need help with a referral, wedding, commission, or payout? Create a support ticket."
        />
      )}

      <Modal open={createOpen} title="Create Support Ticket" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={ticketForm.category}
                onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="wedding">Wedding Issue</option>
                <option value="settlement">Settlement Issue</option>
                <option value="moi_transaction">Commission / Moi Issue</option>
                <option value="technical">Technical Issue</option>
                <option value="other">General Enquiry</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={ticketForm.priority}
                onChange={(e) => setTicketForm({ ...ticketForm, priority: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={4}
              required
              value={ticketForm.description}
              onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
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
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} title={`Ticket ${selected?.ticketNumber || ''}`} onClose={() => setSelected(null)}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">{selected.subject}</h4>
              <StatusBadge status={selected.status} />
            </div>
            <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">{selected.description}</p>
            {selected.resolutionSummary && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <strong>Resolution:</strong> {selected.resolutionSummary}
              </div>
            )}
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {(selected.internalNotes || []).map((n: any, idx: number) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-semibold text-slate-800">{n.authorName}</p>
                  <p className="text-slate-700 mt-0.5">{n.note}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleReply} className="flex gap-2">
              <input
                type="text"
                placeholder="Write a reply..."
                value={replyNote}
                onChange={(e) => setReplyNote(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300"
              />
              <button type="submit" className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-brand-600 text-white font-semibold">
                <Send className="w-3.5 h-3.5" /> Reply
              </button>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
