import React, { useCallback, useEffect, useState } from 'react';
import { Plus, PlaneTakeoff, CheckCircle } from 'lucide-react';
import { travelApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatINR } from '../utils/formatters';

export function TravelPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'goals' | 'packages' | 'partners'>('goals');
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [contribGoal, setContribGoal] = useState<Record<string, unknown> | null>(null);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [partners, setPartners] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [contribForm, setContribForm] = useState({ contributorName: '', familySide: 'bride', amount: 5000, paymentMethod: 'digital_upi', isConfirmed: true });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'goals') setItems((await travelApi.goals({ limit: 50 })).items || []);
      else if (tab === 'packages') setItems((await travelApi.packages({ limit: 50 })).items || []);
      else setItems((await travelApi.partners({ limit: 50 })).items || []);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setForm({});
    setCreateOpen(true);
    weddingsApi.list({ limit: 100 }).then((r) => setWeddings(r.items || [])).catch(() => {});
    travelApi.partners({ limit: 100 }).then((r) => setPartners(r.items || [])).catch(() => {});
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 'partners') await travelApi.createPartner(form);
      else if (tab === 'packages') await travelApi.createPackage(form);
      else await travelApi.createGoal(form);
      notify('Travel record created', 'success');
      setCreateOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleAddContrib = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribGoal) return;
    try {
      await travelApi.addContribution(String(contribGoal._id), contribForm);
      notify('Travel sponsorship recorded; remaining goal recalculated from confirmed eligible contributions', 'success');
      setContribGoal(null);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleBooking = async (goalId: string, bookingStatus: string) => {
    try {
      await travelApi.updateBooking(goalId, {
        bookingStatus,
        bookingReference: bookingStatus === 'confirmed' ? `BK-${Date.now().toString().slice(-6)}` : undefined,
      });
      notify(`Travel booking status updated to ${bookingStatus}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const goalColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'goalCode', header: 'Goal Code', render: (r) => <span className="font-semibold">{String(r.goalCode)}</span> },
    {
      key: 'title',
      header: 'Trip & Type',
      render: (r) => (
        <div>
          <div className="font-semibold text-slate-900">{String(r.title)}</div>
          <div className="text-xs text-slate-500">{String(r.destination)} • {String(r.travelType).replace(/_/g, ' ')}</div>
        </div>
      ),
    },
    {
      key: 'progress',
      header: 'Confirmed Eligible vs Remaining',
      render: (r) => (
        <div className="text-xs">
          <div>Confirmed: <strong className="text-emerald-700">{formatINR(Number(r.confirmedEligibleAmount))}</strong> / {formatINR(Number(r.targetAmount))}</div>
          <div className="text-slate-500">Remaining: <strong>{formatINR(Number(r.remainingAmount))}</strong></div>
        </div>
      ),
    },
    { key: 'bookingStatus', header: 'Booking Status', render: (r) => <StatusBadge status={String(r.bookingStatus)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setContribGoal(r)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-medium">
            <PlaneTakeoff className="h-3.5 w-3.5" /> Sponsor
          </button>
          {r.bookingStatus === 'goal_reached' || r.bookingStatus === 'fundraising' ? (
            <button type="button" onClick={() => handleBooking(String(r._id), 'confirmed')} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium">
              <CheckCircle className="h-3.5 w-3.5" /> Confirm Booking
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  const packageColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'packageCode', header: 'Code', render: (r) => String(r.packageCode) },
    { key: 'title', header: 'Title', render: (r) => String(r.title) },
    { key: 'packageType', header: 'Type', render: (r) => String(r.packageType).replace(/_/g, ' ') },
    { key: 'destination', header: 'Destination', render: (r) => String(r.destination) },
    { key: 'basePrice', header: 'Base Price', render: (r) => formatINR(Number(r.basePrice)) },
  ];

  const partnerColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'partnerCode', header: 'Code', render: (r) => String(r.partnerCode) },
    { key: 'agencyName', header: 'Agency', render: (r) => String(r.agencyName) },
    { key: 'contactPerson', header: 'Contact', render: (r) => String(r.contactPerson) },
    { key: 'phone', header: 'Phone', render: (r) => String(r.phone) },
    { key: 'approvalStatus', header: 'Status', render: (r) => <StatusBadge status={String(r.approvalStatus)} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Travel Sponsorship"
        subtitle="Manage domestic, international, open-date, and family travel goals with confirmed-eligible remaining sponsorship calculation"
        actions={
          <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
            <Plus className="h-4 w-4" /> Add {tab.slice(0, -1)}
          </button>
        }
      />

      <div className="flex gap-2 mb-4">
        {(['goals', 'packages', 'partners'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${tab === t ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t}
          </button>
        ))}
      </div>

      <DataTable columns={tab === 'goals' ? goalColumns : tab === 'packages' ? packageColumns : partnerColumns} data={items} loading={loading} />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={`Create Travel ${tab.slice(0, -1)}`}>
        <form onSubmit={handleCreate} className="space-y-3">
          {tab === 'partners' ? (
            <>
              <FormField label="Agency Name" required><input required className={inputCls} onChange={(e) => setForm({ ...form, agencyName: e.target.value })} /></FormField>
              <FormField label="Contact Person" required><input required className={inputCls} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></FormField>
              <FormField label="Email" required><input type="email" required className={inputCls} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
              <FormField label="Phone" required><input required className={inputCls} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></FormField>
            </>
          ) : tab === 'packages' ? (
            <>
              <FormField label="Partner" required>
                <select required className={inputCls} onChange={(e) => setForm({ ...form, partnerId: e.target.value })}>
                  <option value="">Select Partner...</option>
                  {partners.map((p) => <option key={String(p._id)} value={String(p._id)}>{String(p.agencyName)}</option>)}
                </select>
              </FormField>
              <FormField label="Title" required><input required className={inputCls} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
              <FormField label="Package Type" required>
                <select required className={inputCls} defaultValue="domestic_honeymoon" onChange={(e) => setForm({ ...form, packageType: e.target.value })}>
                  <option value="domestic_honeymoon">Domestic Honeymoon</option>
                  <option value="international_honeymoon">International Honeymoon</option>
                  <option value="open_date_travel">Open-Date Travel</option>
                  <option value="family_trip">Family Trip</option>
                </select>
              </FormField>
              <FormField label="Destination" required><input required className={inputCls} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></FormField>
              <FormField label="Duration Days" required><input type="number" min={1} required className={inputCls} onChange={(e) => setForm({ ...form, durationDays: Number(e.target.value), durationNights: Math.max(0, Number(e.target.value) - 1) })} /></FormField>
              <FormField label="Base Price (INR)" required><input type="number" min={1} required className={inputCls} onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })} /></FormField>
            </>
          ) : (
            <>
              <FormField label="Wedding" required>
                <select required className={inputCls} onChange={(e) => setForm({ ...form, weddingId: e.target.value })}>
                  <option value="">Select Wedding...</option>
                  {weddings.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
                </select>
              </FormField>
              <FormField label="Goal Title" required><input required className={inputCls} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
              <FormField label="Travel Type" required>
                <select required className={inputCls} defaultValue="domestic_honeymoon" onChange={(e) => setForm({ ...form, travelType: e.target.value })}>
                  <option value="domestic_honeymoon">Domestic Honeymoon</option>
                  <option value="international_honeymoon">International Honeymoon</option>
                  <option value="open_date_travel">Open-Date Travel</option>
                  <option value="family_trip">Family Trip</option>
                </select>
              </FormField>
              <FormField label="Destination" required><input required className={inputCls} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></FormField>
              <FormField label="Target Amount (INR)" required><input type="number" min={1} required className={inputCls} onChange={(e) => setForm({ ...form, targetAmount: Number(e.target.value) })} /></FormField>
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(contribGoal)} onClose={() => setContribGoal(null)} title="Record Travel Sponsorship Contribution" maxWidthClass="max-w-md">
        <form onSubmit={handleAddContrib} className="space-y-3">
          <FormField label="Contributor Name" required><input required className={inputCls} value={contribForm.contributorName} onChange={(e) => setContribForm({ ...contribForm, contributorName: e.target.value })} /></FormField>
          <FormField label="Family Side" required>
            <select className={inputCls} value={contribForm.familySide} onChange={(e) => setContribForm({ ...contribForm, familySide: e.target.value })}>
              <option value="bride">Bride Side</option>
              <option value="groom">Groom Side</option>
            </select>
          </FormField>
          <FormField label="Amount (INR)" required><input type="number" min={1} required className={inputCls} value={contribForm.amount} onChange={(e) => setContribForm({ ...contribForm, amount: Number(e.target.value) })} /></FormField>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={contribForm.isConfirmed} onChange={(e) => setContribForm({ ...contribForm, isConfirmed: e.target.checked })} />
            Confirmed & Eligible Contribution
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setContribGoal(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Record</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
