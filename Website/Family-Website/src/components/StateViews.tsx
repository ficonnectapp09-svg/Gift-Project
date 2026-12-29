import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { formatStatus } from '../utils/formatters';

const VARIANT_MAP: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  accepted: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  confirmed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  successful: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  attended: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  upcoming: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  issued: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  open: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  declined: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  blocked: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  inactive: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  suspended: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  failed: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
};

export function StatusBadge({ status }: { status?: string | null }) {
  const key = String(status || 'pending').toLowerCase().replace(/\s+/g, '_');
  const cls = VARIANT_MAP[key] || 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {formatStatus(status)}
    </span>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-ivory-200 dark:bg-slate-800" />
        ))}
      </div>
      <div className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 rounded-xl bg-ivory-200 dark:bg-slate-800" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  title = 'No records found',
  description = 'Records synced from the Wedding Platform will appear here.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-ivory-300 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
      <div className="mx-auto w-12 h-12 rounded-full bg-ivory-200 dark:bg-slate-800 flex items-center justify-center mb-3">
        <Inbox className="w-6 h-6 text-slate-400" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-ivory-100">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 inline-flex items-center px-4 py-2 rounded-xl bg-gold-500 hover:bg-gold-600 text-white text-sm font-semibold transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 p-5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 text-rose-800 dark:text-rose-200">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span className="text-sm font-medium">{message}</span>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
