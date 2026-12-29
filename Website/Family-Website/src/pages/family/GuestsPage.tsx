import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, X } from 'lucide-react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

interface GuestItem {
  id: string;
  fullName: string;
  mobileNumber?: string;
  phone?: string;
  email?: string;
  relationship?: string;
  city?: string;
  rsvpStatus?: string;
  attendanceStatus?: string;
}

export function GuestsPage() {
  const { showToast } = useToast();
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ fullName: '', mobileNumber: '', email: '', relationship: '', city: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await familyApi.getGuests(rsvpFilter === 'all' ? {} : { rsvpStatus: rsvpFilter });
      setGuests(Array.isArray(res) ? res : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rsvpFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) =>
        g.fullName?.toLowerCase().includes(q) ||
        (g.mobileNumber || g.phone || '').toLowerCase().includes(q) ||
        (g.city || '').toLowerCase().includes(q)
    );
  }, [guests, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await familyApi.createGuest(form);
      showToast('Guest added successfully', 'success');
      setModalOpen(false);
      setForm({ fullName: '', mobileNumber: '', email: '', relationship: '', city: '' });
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Full Name', 'Mobile', 'Email', 'Relationship', 'City', 'RSVP', 'Attendance'].join(','),
      ...filtered.map((g) =>
        [
          `"${(g.fullName || '').replace(/"/g, '""')}"`,
          g.mobileNumber || g.phone || '',
          g.email || '',
          g.relationship || '',
          g.city || '',
          g.rsvpStatus || 'pending',
          g.attendanceStatus || 'not_attended',
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'family-guests.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Guest Management</h1>
          <p className="text-sm text-slate-500">Family-isolated guest directory, RSVP & attendance</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold hover:bg-ivory-200"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-bride-600 hover:bg-bride-700 text-white text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Guest
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, mobile, or city..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <select
          value={rsvpFilter}
          onChange={(e) => setRsvpFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
        >
          <option value="all">All RSVP</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="declined">Declined</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}
      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No guests found"
          description="Add guests to manage invitations, RSVP, attendance, and Moi cards."
          actionLabel="Add Guest"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-ivory-100 dark:bg-slate-800/60 text-xs text-slate-500">
              <tr>
                <th className="text-left px-4 py-3">Name</th>
                <th className="text-left px-4 py-3">Mobile</th>
                <th className="text-left px-4 py-3">Relationship</th>
                <th className="text-left px-4 py-3">City</th>
                <th className="text-left px-4 py-3">RSVP</th>
                <th className="text-left px-4 py-3">Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-200 dark:divide-slate-800">
              {filtered.map((g) => (
                <tr key={g.id} className="hover:bg-ivory-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold">{g.fullName}</td>
                  <td className="px-4 py-3">{g.mobileNumber || g.phone || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{g.relationship || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{g.city || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={g.rsvpStatus || 'pending'} /></td>
                  <td className="px-4 py-3"><StatusBadge status={g.attendanceStatus || 'not_attended'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Add Guest</h2>
              <button onClick={() => setModalOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input
                required
                placeholder="Full Name *"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                required
                placeholder="Mobile Number *"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder="Relationship (e.g., Uncle, Friend)"
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <input
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold"
              >
                {saving ? 'Saving...' : 'Save Guest'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
