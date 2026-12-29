import React from 'react';
import { Loader2, Inbox } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading data...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center py-12 text-slate-500 gap-2.5">
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function EmptyState({
  title = 'No records found',
  description = 'Adjust your search filters or create a new entry.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center bg-white rounded-xl border border-slate-200 border-dashed">
      <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs text-slate-500 max-w-sm">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
