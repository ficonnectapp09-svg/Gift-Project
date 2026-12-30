import React from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { PaginationMeta } from '../../types';

export function PageHeader({
  overline,
  title,
  subtitle,
  actions,
}: {
  overline?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        {overline ? (
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#780B2C] mb-0.5">{overline}</p>
        ) : null}
        <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#17171C]">{title}</h1>
        {subtitle ? <p className="text-sm text-[#64748B] mt-0.5">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'default' | 'brand' | 'emerald' | 'amber' | 'rose' | 'indigo' | 'mint' | 'gold' | 'lavender';
}) {
  const cardBg: Record<string, string> = {
    default: 'bg-white border-[#E8E7E4]',
    rose: 'bg-[#F6E4E8] border-[#E8E7E4]',
    brand: 'bg-[#F6E4E8] border-[#E8E7E4]',
    mint: 'bg-[#E2F3EB] border-[#E8E7E4]',
    emerald: 'bg-[#E2F3EB] border-[#E8E7E4]',
    gold: 'bg-[#FAF1DC] border-[#E8E7E4]',
    amber: 'bg-[#FAF1DC] border-[#E8E7E4]',
    lavender: 'bg-[#EEE9F6] border-[#E8E7E4]',
    indigo: 'bg-[#EEE9F6] border-[#E8E7E4]',
  };
  const iconColor: Record<string, string> = {
    default: 'text-[#64748B]',
    rose: 'text-[#780B2C]',
    brand: 'text-[#780B2C]',
    mint: 'text-[#075A46]',
    emerald: 'text-[#075A46]',
    gold: 'text-[#C9952A]',
    amber: 'text-[#C9952A]',
    lavender: 'text-[#5B21B6]',
    indigo: 'text-[#5B21B6]',
  };
  return (
    <div className={`rounded-2xl border p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-sm transition-shadow ${cardBg[tone]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          {icon ? <div className={`mb-2 ${iconColor[tone]}`}>{icon}</div> : null}
          <p className="text-2xl font-bold text-[#17171C] leading-tight">{value}</p>
          <p className="mt-1 text-xs font-medium text-[#64748B]">{label}</p>
          {hint ? <p className="mt-1 text-[11px] text-[#64748B]">{hint}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function SearchFilterBar({
  search,
  onSearchChange,
  placeholder = 'Search...',
  children,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  children?: React.ReactNode;
}) {
  const [localSearch, setLocalSearch] = React.useState(search);

  React.useEffect(() => {
    setLocalSearch(search);
  }, [search]);

  React.useEffect(() => {
    if (localSearch === search) return;
    const timer = window.setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [localSearch, search, onSearchChange]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3.5 mb-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
      <div className="relative flex-1 min-w-[220px]">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
        />
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2.5">{children}</div> : null}
    </div>
  );
}

export function Pagination({
  meta,
  onPageChange,
}: {
  meta?: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  if (!meta || meta.total === 0) return null;
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white border-t border-slate-200 text-xs text-slate-600 rounded-b-xl">
      <span>
        Showing page <strong>{meta.page}</strong> of <strong>{meta.totalPages}</strong> ({meta.total} total records)
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!meta.hasPrev}
          onClick={() => onPageChange(meta.page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-medium hover:bg-slate-50 disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>
        <button
          type="button"
          disabled={!meta.hasNext}
          onClick={() => onPageChange(meta.page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-medium hover:bg-slate-50 disabled:opacity-40"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
