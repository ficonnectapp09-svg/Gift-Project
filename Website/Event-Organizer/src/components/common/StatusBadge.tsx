import { formatLabel } from '../../utils/formatters';

const COLOR_MAP: Record<string, string> = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  qualified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  settled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  bank_payout_confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  eligible: 'bg-teal-50 text-teal-700 border-teal-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
  ongoing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  wedding_approved: 'bg-sky-50 text-sky-700 border-sky-200',
  wedding_created: 'bg-amber-50 text-amber-700 border-amber-200',
  registered: 'bg-amber-50 text-amber-700 border-amber-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  under_review: 'bg-amber-50 text-amber-700 border-amber-200',
  requested: 'bg-amber-50 text-amber-700 border-amber-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  processing_with_bank: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  pending_bank_transfer: 'bg-amber-50 text-amber-700 border-amber-200',
  open: 'bg-sky-50 text-sky-700 border-sky-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  ineligible: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200',
  unsettled: 'bg-slate-100 text-slate-700 border-slate-200',
  bride: 'bg-bride-50 text-bride-700 border-bride-100',
  groom: 'bg-groom-50 text-groom-700 border-groom-100',
};

export function StatusBadge({ status }: { status?: string | null }) {
  const key = (status || '').toLowerCase();
  const classes = COLOR_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${classes}`}>
      {formatLabel(status)}
    </span>
  );
}
