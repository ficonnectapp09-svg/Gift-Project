import React, { useCallback, useEffect, useState } from 'react';
import { Plus, QrCode, Printer, RefreshCw, ShieldAlert } from 'lucide-react';
import { moiCardsApi, weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, SearchFilterBar } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatDateTime } from '../utils/formatters';
import { PaginationMeta } from '../types';

export function MoiCardsPage() {
  const { notify } = useToast();
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<'cards' | 'batches' | 'scans'>('cards');
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | undefined>();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [batchOpen, setBatchOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [printSheet, setPrintSheet] = useState<Record<string, unknown> | null>(null);
  const [scanResult, setScanResult] = useState<Record<string, unknown> | null>(null);
  const [weddings, setWeddings] = useState<Record<string, unknown>[]>([]);
  const [saving, setSaving] = useState(false);

  const [batchForm, setBatchForm] = useState({
    weddingId: '',
    familySide: 'bride',
    templateName: 'Royal Heritage',
    cardColorHex: '#be185d',
    quantity: 25,
    autoIssue: true,
  });

  const [scanForm, setScanForm] = useState({ cardId: '', qrPayload: '', scanContext: 'counter_check', remarks: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res =
        tab === 'cards'
          ? await moiCardsApi.list({ page, limit: 15, search: search || undefined })
          : tab === 'batches'
          ? await moiCardsApi.batches({ page, limit: 15 })
          : await moiCardsApi.scans({ page, limit: 15 });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (batchOpen) {
      weddingsApi.list({ limit: 100 }).then((r) => setWeddings(r.items || [])).catch(() => {});
    }
  }, [batchOpen]);

  const handleSideChange = (side: string) => {
    setBatchForm((p) => ({
      ...p,
      familySide: side,
      cardColorHex: side === 'bride' ? '#be185d' : '#1d4ed8',
    }));
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await moiCardsApi.createBatch(batchForm);
      notify('Moi card batch & signed QR tokens generated', 'success');
      setBatchOpen(false);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (card: Record<string, unknown>, status: string) => {
    try {
      await moiCardsApi.updateStatus(String(card._id), { status });
      notify(`Card status updated to ${status}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleReplace = async (id: string) => {
    try {
      const res = await moiCardsApi.replaceCard(id, 'Lost card replacement issued');
      notify(`Replacement card issued: ${String((res.replacement as Record<string, unknown>).cardId)}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const openPrintSheet = async (batchId: string) => {
    try {
      setPrintSheet(await moiCardsApi.printSheet(batchId));
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await moiCardsApi.scan({
        cardId: scanForm.cardId || undefined,
        qrPayload: scanForm.qrPayload || undefined,
        scanContext: scanForm.scanContext,
        remarks: scanForm.remarks || undefined,
      });
      setScanResult(res);
      notify('QR scan verified and logged (no payment auto-created)', 'info');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const cardColumns: TableColumn<Record<string, unknown>>[] = [
    {
      key: 'cardId',
      header: 'Card & Serial',
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-5 rounded border border-slate-300 shrink-0" style={{ backgroundColor: String(r.cardColorHex) }} />
          <div>
            <div className="font-semibold text-xs text-slate-900">{String(r.cardId)}</div>
            <div className="text-[11px] text-slate-500">Serial: {String(r.serialNumber)}</div>
          </div>
        </div>
      ),
    },
    { key: 'familySide', header: 'Side', render: (r) => <StatusBadge status={String(r.familySide)} /> },
    {
      key: 'wedding',
      header: 'Wedding',
      render: (r) => {
        const w = r.weddingId as { weddingCode?: string } | null;
        return w?.weddingCode || '-';
      },
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={String(r.status)} /> },
    { key: 'scanCount', header: 'Scans', render: (r) => <span className="font-medium">{Number(r.scanCount || 0)}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          {hasPermission('moi_cards:update') && r.status !== 'replaced' ? (
            <>
              <button
                type="button"
                onClick={() => handleToggleStatus(r, r.status === 'active' ? 'inactive' : 'active')}
                className="px-2 py-1 rounded text-xs border border-slate-200 hover:bg-slate-100"
              >
                {r.status === 'active' ? 'Deactivate' : 'Activate'}
              </button>
              <button
                type="button"
                onClick={() => handleReplace(String(r._id))}
                className="p-1.5 rounded border border-amber-200 text-amber-700 hover:bg-amber-50"
                title="Report Lost & Replace Card"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  const batchColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'batchCode', header: 'Batch ID', render: (r) => <span className="font-semibold">{String(r.batchCode)}</span> },
    { key: 'templateName', header: 'Template', render: (r) => String(r.templateName) },
    { key: 'familySide', header: 'Side', render: (r) => <StatusBadge status={String(r.familySide)} /> },
    { key: 'range', header: 'Serial Range', render: (r) => `${String(r.serialPrefix)} (${String(r.serialStart)}–${String(r.serialEnd)})` },
    { key: 'quantity', header: 'Qty', render: (r) => Number(r.quantity) },
    {
      key: 'print',
      header: 'Print Sheet',
      render: (r) => (
        <button type="button" onClick={() => openPrintSheet(String(r._id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800">
          <Printer className="h-3.5 w-3.5" /> Print Cards
        </button>
      ),
    },
  ];

  const scanColumns: TableColumn<Record<string, unknown>>[] = [
    { key: 'cardId', header: 'Card ID', render: (r) => <span className="font-semibold">{String(r.cardId)}</span> },
    { key: 'familySide', header: 'Side', render: (r) => <StatusBadge status={String(r.familySide)} /> },
    { key: 'verificationResult', header: 'Result', render: (r) => <StatusBadge status={String(r.verificationResult)} /> },
    { key: 'scanContext', header: 'Context', render: (r) => String(r.scanContext).replace(/_/g, ' ') },
    { key: 'scannedAt', header: 'Timestamp', render: (r) => formatDateTime(String(r.scannedAt)) },
  ];

  return (
    <div>
      <PageHeader
        title="Moi Card Management"
        subtitle="Manage side-colored card templates, batch serial generation, HMAC-signed QR tokens, print sheets, replacements, and scan telemetry"
        actions={
          <div className="flex items-center gap-2">
            {hasPermission('moi_cards:scan') ? (
              <button type="button" onClick={() => { setScanResult(null); setScanOpen(true); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium hover:bg-slate-50">
                <QrCode className="h-4 w-4" /> Verify QR Scan
              </button>
            ) : null}
            {hasPermission('moi_cards:create') ? (
              <button type="button" onClick={() => setBatchOpen(true)} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700">
                <Plus className="h-4 w-4" /> Generate Card Batch
              </button>
            ) : null}
          </div>
        }
      />

      <div className="flex gap-2 mb-4">
        {(['cards', 'batches', 'scans'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTab(t); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize ${tab === t ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
          >
            {t === 'cards' ? 'Issued Moi Cards' : t === 'batches' ? 'Card Batches & Print' : 'QR Scan History'}
          </button>
        ))}
      </div>

      {tab === 'cards' ? (
        <SearchFilterBar search={search} onSearchChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search Card ID, serial number, template..." />
      ) : null}

      <DataTable
        columns={tab === 'cards' ? cardColumns : tab === 'batches' ? batchColumns : scanColumns}
        data={items}
        loading={loading}
        pagination={pagination}
        onPageChange={setPage}
      />

      <Modal open={batchOpen} onClose={() => setBatchOpen(false)} title="Generate Moi Card Batch">
        <form onSubmit={handleCreateBatch} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Wedding" required>
            <select required className={inputCls} value={batchForm.weddingId} onChange={(e) => setBatchForm({ ...batchForm, weddingId: e.target.value })}>
              <option value="">Select Wedding...</option>
              {weddings.map((w) => <option key={String(w._id)} value={String(w._id)}>{String(w.weddingCode)} — {String(w.brideName)} & {String(w.groomName)}</option>)}
            </select>
          </FormField>
          <FormField label="Family Side (Controls Visual Card Color)" required>
            <select required className={inputCls} value={batchForm.familySide} onChange={(e) => handleSideChange(e.target.value)}>
              <option value="bride">Bride Side (Rose)</option>
              <option value="groom">Groom Side (Royal Blue)</option>
            </select>
          </FormField>
          <FormField label="Template Name" required><input required className={inputCls} value={batchForm.templateName} onChange={(e) => setBatchForm({ ...batchForm, templateName: e.target.value })} /></FormField>
          <FormField label="Card Color Hex" required><input type="color" className="h-10 w-full rounded-lg border border-slate-200 p-1" value={batchForm.cardColorHex} onChange={(e) => setBatchForm({ ...batchForm, cardColorHex: e.target.value })} /></FormField>
          <FormField label="Quantity" required><input type="number" min={1} max={1000} required className={inputCls} value={batchForm.quantity} onChange={(e) => setBatchForm({ ...batchForm, quantity: Number(e.target.value) })} /></FormField>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 pt-6">
            <input type="checkbox" checked={batchForm.autoIssue} onChange={(e) => setBatchForm({ ...batchForm, autoIssue: e.target.checked })} />
            Issue & Activate Cards Immediately
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBatchOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">{saving ? 'Generating...' : 'Generate Batch'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={scanOpen} onClose={() => setScanOpen(false)} title="Verify & Log Moi Card QR Scan" maxWidthClass="max-w-lg">
        <div className="mb-3 rounded-lg bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-xs text-amber-800">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>Scanning a Moi Card verifies card authenticity and records a scan log only — it never automatically records a successful payment.</span>
        </div>
        <form onSubmit={handleScan} className="space-y-3">
          <FormField label="Signed QR Payload Token"><input className={inputCls} value={scanForm.qrPayload} onChange={(e) => setScanForm({ ...scanForm, qrPayload: e.target.value })} placeholder="Paste signed base64url QR token..." /></FormField>
          <FormField label="Or Card ID"><input className={inputCls} value={scanForm.cardId} onChange={(e) => setScanForm({ ...scanForm, cardId: e.target.value })} placeholder="MOI-B-..." /></FormField>
          <FormField label="Remarks"><input className={inputCls} value={scanForm.remarks} onChange={(e) => setScanForm({ ...scanForm, remarks: e.target.value })} /></FormField>
          <button type="submit" className="w-full py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Verify QR & Log Scan</button>
        </form>
        {scanResult ? (
          <pre className="mt-4 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200 overflow-x-auto max-h-60">
            {JSON.stringify(scanResult, null, 2)}
          </pre>
        ) : null}
      </Modal>

      <Modal open={Boolean(printSheet)} onClose={() => setPrintSheet(null)} title="Print-Ready Moi Card Sheet" maxWidthClass="max-w-5xl">
        {printSheet ? (
          <div>
            <div className="flex justify-end mb-4 no-print">
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
                <Printer className="h-4 w-4" /> Print Batch
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {((printSheet.cards as Record<string, unknown>[]) || []).map((c) => (
                <div key={String(c.id)} className="rounded-xl border-2 p-4 flex items-center justify-between gap-3" style={{ borderColor: String(c.cardColorHex), backgroundColor: String(c.accentColorHex) }}>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: String(c.cardColorHex) }}>
                      {String(c.familySide)} Side Moi Card
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-1">{String(c.cardId)}</div>
                    <div className="text-[11px] text-slate-600">Serial: {String(c.serialNumber)}</div>
                  </div>
                  <img src={String(c.qrDataUrl)} alt={String(c.cardId)} className="h-20 w-20 rounded bg-white p-1 border" />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
