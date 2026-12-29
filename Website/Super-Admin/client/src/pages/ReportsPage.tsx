import React, { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { reportsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/common/PageControls';
import { LoadingSpinner, EmptyState } from '../components/common/FeedbackStates';
import { downloadBlob } from '../utils/formatters';
import { DateRangePicker } from '../components/common/DateTimePickers';

const REPORT_TYPES = [
  { id: 'weddings', label: 'Weddings' },
  { id: 'families', label: 'Families' },
  { id: 'organizers', label: 'Organizers' },
  { id: 'guests', label: 'Guests' },
  { id: 'moi_cards', label: 'Moi Cards' },
  { id: 'moi_collections', label: 'Moi Collections' },
  { id: 'gifts', label: 'Gifts' },
  { id: 'travel', label: 'Travel Sponsorship' },
  { id: 'invitations', label: 'Invitations' },
  { id: 'collection_executives', label: 'Collection Executives' },
  { id: 'platform_revenue', label: 'Platform Revenue' },
  { id: 'commissions', label: 'Commissions' },
  { id: 'settlements', label: 'Settlements' },
  { id: 'refunds', label: 'Refunds' },
];

export function ReportsPage() {
  const { notify } = useToast();
  const [reportType, setReportType] = useState('weddings');
  const [filters, setFilters] = useState({ startDate: '', endDate: '', familySide: 'both' });
  const [dataset, setDataset] = useState<{ title: string; headers: string[]; rows: (string | number | boolean)[][] } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportsApi.preview(reportType, {
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        familySide: filters.familySide !== 'both' ? filters.familySide : undefined,
      });
      setDataset(res);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [reportType, filters, notify]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    try {
      const blob = await reportsApi.exportFile(reportType, format, {
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        familySide: filters.familySide !== 'both' ? filters.familySide : undefined,
      });
      downloadBlob(blob, `${reportType}-report.${format}`);
      notify(`Exported ${format.toUpperCase()} report`, 'success');
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate filtered reports across all 14 platform domains with CSV, Excel (.xlsx), and PDF exports"
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => handleExport('csv')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold hover:bg-slate-50">
              <Download className="h-4 w-4" /> CSV
            </button>
            <button type="button" onClick={() => handleExport('xlsx')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100">
              <Download className="h-4 w-4" /> Excel (.xlsx)
            </button>
            <button type="button" onClick={() => handleExport('pdf')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">
              <Download className="h-4 w-4" /> PDF
            </button>
          </div>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 flex flex-wrap items-center gap-3">
        <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-lg font-medium">
          {REPORT_TYPES.map((r) => (
            <option key={r.id} value={r.id}>{r.label} Report</option>
          ))}
        </select>
        <DateRangePicker
          startDate={filters.startDate}
          endDate={filters.endDate}
          onChangeStart={(v) => setFilters((p) => ({ ...p, startDate: v }))}
          onChangeEnd={(v) => setFilters((p) => ({ ...p, endDate: v }))}
        />
        <select value={filters.familySide} onChange={(e) => setFilters((p) => ({ ...p, familySide: e.target.value }))} className="px-3 py-2 text-sm border border-slate-200 rounded-lg">
          <option value="both">Both Family Sides</option>
          <option value="bride">Bride Side Only</option>
          <option value="groom">Groom Side Only</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : !dataset || dataset.rows.length === 0 ? (
        <EmptyState title={`No rows in ${dataset?.title || 'report'}`} description="Try widening your date filter or selecting another domain report." />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900">{dataset.title}</h3>
            <span className="text-xs text-slate-500">{dataset.rows.length} row(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase">
                  {dataset.headers.map((h) => (
                    <th key={h} className="px-4 py-2.5 font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dataset.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 whitespace-nowrap">{String(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
