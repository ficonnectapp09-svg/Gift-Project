import React from 'react';

const VARIANT_CLASSES: Record<string, string> = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  bank_payout_confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  settled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  acknowledged: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  matched: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  pending_review: 'bg-amber-50 text-amber-700 border-amber-200',
  pending_bank_transfer: 'bg-amber-50 text-amber-700 border-amber-200',
  partially_funded: 'bg-amber-50 text-amber-700 border-amber-200',
  fundraising: 'bg-sky-50 text-sky-700 border-sky-200',
  upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
  issued: 'bg-sky-50 text-sky-700 border-sky-200',
  processing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  escalated: 'bg-orange-50 text-orange-700 border-orange-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
  bride: 'bg-bride-50 text-bride-700 border-bride-100',
  groom: 'bg-groom-50 text-groom-700 border-groom-100',
};

export function StatusBadge({ status, label }: { status?: string | null; label?: string }) {
  const key = (status || 'unknown').toLowerCase();
  const classes = VARIANT_CLASSES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const display = label || key.replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${classes}`}>
      {display}
    </span>
  );
}
