import React, { useCallback, useEffect, useState } from 'react';
import { Plus, CheckCircle, ShieldAlert } from 'lucide-react';
import { financeApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PageHeader, StatCard } from '../components/common/PageControls';
import { DataTable, TableColumn } from '../components/common/DataTable';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { FormField, inputCls } from '../components/common/FormField';
import { formatDateTime, formatINR } from '../utils/formatters';

type FinanceTab = 'overview' | 'settlements' | 'payouts' | 'refunds' | 'rules' | 'reconciliation' | 'ledger';

export function FinancePage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<FinanceTab>('overview');
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [commissionRules, setCommissionRules] = useState<Record<string, unknown>[]>([]);
  const [feeRules, setFeeRules] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const [ruleModal, setRuleModal] = useState<'commission' | 'fee' | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'overview') setOverview(await financeApi.overview());
      else if (tab === 'settlements') setItems((await financeApi.settlementRequests({ limit: 50 })).items || []);
      else if (tab === 'payouts') setItems((await financeApi.settlementRecords({ limit: 50 })).items || []);
      else if (tab === 'refunds') setItems((await financeApi.refunds({ limit: 50 })).items || []);
      else if (tab === 'reconciliation') setItems((await financeApi.reconciliations({ limit: 50 })).items || []);
      else if (tab === 'ledger') setItems((await financeApi.ledger({ limit: 100 })).items || []);
      else if (tab === 'rules') {
        const [c, f] = await Promise.all([financeApi.commissionRules(), financeApi.feeRules()]);
        setCommissionRules(c || []);
        setFeeRules(f || []);
      }
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [tab, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReviewSettlement = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await financeApi.reviewSettlementRequest(id, { status, payoutMode: 'neft' });
      notify(`Settlement request ${status}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleConfirmPayout = async (id: string) => {
    const utr = window.prompt('Enter verified Bank UTR / Provider Payout ID before confirming completed payout:');
    if (!utr) return;
    try {
      await financeApi.confirmBankPayout(id, {
        payoutExecutionStatus: 'bank_payout_confirmed',
        bankUtrOrProviderPayoutId: utr,
      });
      notify('Bank payout confirmed with UTR and debited in ledger', 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleProcessRefund = async (id: string, status: 'refunded' | 'rejected') => {
    try {
      await financeApi.processRefund(id, { status, providerRefundId: status === 'refunded' ? `RF-${Date.now()}` : undefined });
      notify(`Refund marked ${status}`, 'success');
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (ruleModal === 'commission') await financeApi.createCommissionRule(form);
      else await financeApi.createFeeRule(form);
      notify('Financial rule saved', 'success');
      setRuleModal(null);
      void loadData();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  const settlementReqCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'requestCode', header: 'Request ID', render: (r) => String(r.requestCode) },
    { key: 'beneficiaryType', header: 'Beneficiary', render: (r) => String(r.beneficiaryType).replace(/_/g, ' ') },
    { key: 'netPayableAmount', header: 'Net Payable', render: (r) => <strong>{formatINR(Number(r.netPayableAmount))}</strong> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={String(r.status)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status === 'pending' ? (
          <div className="flex gap-1.5">
            <button type="button" onClick={() => handleReviewSettlement(String(r._id), 'approved')} className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium">Approve</button>
            <button type="button" onClick={() => handleReviewSettlement(String(r._id), 'rejected')} className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 text-xs font-medium">Reject</button>
          </div>
        ) : null,
    },
  ];

  const payoutCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'settlementCode', header: 'Settlement ID', render: (r) => String(r.settlementCode) },
    { key: 'beneficiaryType', header: 'Beneficiary', render: (r) => String(r.beneficiaryType).replace(/_/g, ' ') },
    { key: 'netPayoutAmount', header: 'Net Payout', render: (r) => <strong>{formatINR(Number(r.netPayoutAmount))}</strong> },
    { key: 'bankUtrOrProviderPayoutId', header: 'UTR / Payout ID', render: (r) => String(r.bankUtrOrProviderPayoutId || 'Awaiting Bank UTR') },
    { key: 'payoutExecutionStatus', header: 'Bank Status', render: (r) => <StatusBadge status={String(r.payoutExecutionStatus)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.payoutExecutionStatus !== 'bank_payout_confirmed' ? (
          <button type="button" onClick={() => handleConfirmPayout(String(r._id))} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-medium">
            <CheckCircle className="h-3.5 w-3.5" /> Confirm UTR
          </button>
        ) : null,
    },
  ];

  const refundCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'refundCode', header: 'Refund ID', render: (r) => String(r.refundCode) },
    { key: 'sourceModule', header: 'Source', render: (r) => String(r.sourceModule).replace(/_/g, ' ') },
    { key: 'refundAmount', header: 'Amount', render: (r) => formatINR(Number(r.refundAmount)) },
    { key: 'reason', header: 'Reason', render: (r) => String(r.reason) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={String(r.status)} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) =>
        r.status === 'pending' ? (
          <div className="flex gap-1.5">
            <button type="button" onClick={() => handleProcessRefund(String(r._id), 'refunded')} className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium">Execute Refund</button>
            <button type="button" onClick={() => handleProcessRefund(String(r._id), 'rejected')} className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 text-xs font-medium">Reject</button>
          </div>
        ) : null,
    },
  ];

  const ledgerCols: TableColumn<Record<string, unknown>>[] = [
    { key: 'entryCode', header: 'Entry Code', render: (r) => <span className="font-semibold text-xs">{String(r.entryCode)}</span> },
    { key: 'accountType', header: 'Account', render: (r) => String(r.accountType).replace(/_/g, ' ') },
    { key: 'entryType', header: 'Dr/Cr', render: (r) => <StatusBadge status={r.entryType === 'credit' ? 'completed' : 'escalated'} label={String(r.entryType)} /> },
    { key: 'category', header: 'Category', render: (r) => String(r.category).replace(/_/g, ' ') },
    { key: 'amount', header: 'Amount', render: (r) => <strong>{formatINR(Number(r.amount))}</strong> },
    { key: 'isSettledInBank', header: 'Bank Settled', render: (r) => (r.isSettledInBank ? 'Yes' : 'Internal Ledger') },
    { key: 'postedAt', header: 'Posted At', render: (r) => <span className="text-xs">{formatDateTime(String(r.postedAt))}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Finance & Settlements"
        subtitle="Manage platform fees, organizer commissions, internal accounting ledger vs. confirmed bank payouts, refunds, and reconciliation"
        actions={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setForm({ calculationType: 'percentage', percentageRate: 2.5, fixedAmount: 0, minEligibleAmount: 0 }); setRuleModal('commission'); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold hover:bg-slate-50">
              <Plus className="h-4 w-4" /> Commission Rule
            </button>
            <button type="button" onClick={() => { setForm({ applicableModule: 'moi_transaction', feeType: 'percentage', percentageRate: 1.5, fixedFee: 0, taxPercentage: 18 }); setRuleModal('fee'); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700">
              <Plus className="h-4 w-4" /> Platform Fee Rule
            </button>
          </div>
        }
      />

      <div className="flex overflow-x-auto gap-2 mb-5">
        {(['overview', 'settlements', 'payouts', 'refunds', 'rules', 'reconciliation', 'ledger'] as FinanceTab[]).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-xs font-semibold capitalize whitespace-nowrap ${tab === t ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {t === 'payouts' ? 'Bank Payout Records' : t === 'settlements' ? 'Settlement Requests' : t}
          </button>
        ))}
      </div>

      {tab === 'overview' && overview ? (
        <div className="space-y-5">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{String((overview.internalLedgerBalances as Record<string, unknown>)?.note)}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Internal Platform Revenue" value={formatINR((overview.internalLedgerBalances as Record<string, number>)?.platformRevenue)} tone="emerald" />
            <StatCard label="Family Payable Ledger Balance" value={formatINR((overview.internalLedgerBalances as Record<string, number>)?.familyPayableBalance)} tone="indigo" />
            <StatCard label="Organizer Payable Balance" value={formatINR((overview.internalLedgerBalances as Record<string, number>)?.organizerPayableBalance)} tone="amber" />
            <StatCard label="Confirmed Bank Payouts" value={formatINR((overview.bankPayouts as Record<string, number>)?.confirmedTotal)} hint={`${(overview.bankPayouts as Record<string, number>)?.confirmedCount || 0} confirmed UTRs`} tone="brand" />
          </div>
        </div>
      ) : tab === 'rules' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold mb-3">Configurable Commission Rules</h3>
            <pre className="text-xs bg-slate-50 p-3 rounded border overflow-x-auto max-h-80">{JSON.stringify(commissionRules, null, 2)}</pre>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <h3 className="text-sm font-bold mb-3">Configurable Platform Fee Rules</h3>
            <pre className="text-xs bg-slate-50 p-3 rounded border overflow-x-auto max-h-80">{JSON.stringify(feeRules, null, 2)}</pre>
          </div>
        </div>
      ) : tab === 'reconciliation' ? (
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <pre className="text-xs bg-slate-50 p-3 rounded border overflow-x-auto max-h-96">{JSON.stringify(items, null, 2)}</pre>
        </div>
      ) : (
        <DataTable
          columns={tab === 'settlements' ? settlementReqCols : tab === 'payouts' ? payoutCols : tab === 'refunds' ? refundCols : ledgerCols}
          data={items}
          loading={loading}
        />
      )}

      <Modal open={Boolean(ruleModal)} onClose={() => setRuleModal(null)} title={ruleModal === 'commission' ? 'Create Organizer Commission Rule' : 'Create Platform Fee Rule'} maxWidthClass="max-w-lg">
        <form onSubmit={handleCreateRule} className="space-y-3">
          <FormField label="Rule Name" required><input required className={inputCls} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          {ruleModal === 'commission' ? (
            <>
              <FormField label="Calculation Type" required>
                <select className={inputCls} value={String(form.calculationType || 'percentage')} onChange={(e) => setForm({ ...form, calculationType: e.target.value })}>
                  <option value="percentage">Percentage of Eligible Moi Volume</option>
                  <option value="fixed">Fixed Per Eligible Wedding</option>
                  <option value="hybrid">Hybrid (Percentage + Fixed)</option>
                </select>
              </FormField>
              <FormField label="Percentage Rate (%)"><input type="number" step="0.01" className={inputCls} value={Number(form.percentageRate || 0)} onChange={(e) => setForm({ ...form, percentageRate: Number(e.target.value) })} /></FormField>
              <FormField label="Fixed Amount (INR)"><input type="number" className={inputCls} value={Number(form.fixedAmount || 0)} onChange={(e) => setForm({ ...form, fixedAmount: Number(e.target.value) })} /></FormField>
              <FormField label="Minimum Eligible Collection (INR)"><input type="number" className={inputCls} value={Number(form.minEligibleAmount || 0)} onChange={(e) => setForm({ ...form, minEligibleAmount: Number(e.target.value) })} /></FormField>
            </>
          ) : (
            <>
              <FormField label="Applicable Module">
                <select className={inputCls} value={String(form.applicableModule || 'moi_transaction')} onChange={(e) => setForm({ ...form, applicableModule: e.target.value })}>
                  <option value="moi_transaction">Moi Transactions</option>
                  <option value="gift_contribution">Gift Contributions</option>
                  <option value="travel_contribution">Travel Contributions</option>
                  <option value="settlement">Settlements</option>
                  <option value="all">All Modules</option>
                </select>
              </FormField>
              <FormField label="Fee Type">
                <select className={inputCls} value={String(form.feeType || 'percentage')} onChange={(e) => setForm({ ...form, feeType: e.target.value })}>
                  <option value="percentage">Percentage</option>
                  <option value="fixed">Fixed</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </FormField>
              <FormField label="Percentage Rate (%)"><input type="number" step="0.01" className={inputCls} value={Number(form.percentageRate || 0)} onChange={(e) => setForm({ ...form, percentageRate: Number(e.target.value) })} /></FormField>
              <FormField label="Fixed Fee (INR)"><input type="number" className={inputCls} value={Number(form.fixedFee || 0)} onChange={(e) => setForm({ ...form, fixedFee: Number(e.target.value) })} /></FormField>
              <FormField label="GST / Tax (%)"><input type="number" className={inputCls} value={Number(form.taxPercentage || 18)} onChange={(e) => setForm({ ...form, taxPercentage: Number(e.target.value) })} /></FormField>
            </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setRuleModal(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-medium">Save Rule</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
