import React, { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { weddingsApi } from '../api/modules';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatCard } from '../components/common/PageControls';
import { StatusBadge } from '../components/common/StatusBadge';
import { LoadingSpinner } from '../components/common/FeedbackStates';
import { formatDate, formatDateTime, formatINR } from '../utils/formatters';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'bride_family', label: 'Bride Family' },
  { id: 'groom_family', label: 'Groom Family' },
  { id: 'guests', label: 'Guests' },
  { id: 'moi_cards', label: 'Moi Cards' },
  { id: 'moi_transactions', label: 'Moi Transactions' },
  { id: 'gift_registry', label: 'Gift Registry' },
  { id: 'travel_sponsorship', label: 'Travel Sponsorship' },
  { id: 'invitations', label: 'Invitations' },
  { id: 'collections', label: 'Collections' },
  { id: 'finance', label: 'Finance' },
  { id: 'reports', label: 'Reports' },
  { id: 'activity_history', label: 'Activity History' },
] as const;

export function WeddingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { notify } = useToast();
  const { hasPermission } = useAuth();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTab = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await weddingsApi.workspace(id, activeTab);
      setPayload(res);
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, activeTab, notify]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  const wedding = payload?.wedding as Record<string, unknown> | undefined;

  const handleQuickApprove = async (nextStatus: string) => {
    if (!id) return;
    try {
      await weddingsApi.approve(id, { status: nextStatus });
      notify(`Wedding updated to ${nextStatus}`, 'success');
      void loadTab();
    } catch (err) {
      notify(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div>
      <div className="mb-3">
        <Link to="/weddings" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-brand-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Weddings
        </Link>
      </div>

      <PageHeader
        title={wedding ? `${String(wedding.brideName)} & ${String(wedding.groomName)}` : 'Wedding Workspace'}
        subtitle={
          wedding
            ? `${String(wedding.weddingCode)} • ${formatDate(String(wedding.weddingDate))} ${String(wedding.weddingTime)} • ${String(wedding.venue)}, ${String(wedding.district)}`
            : 'Loading wedding details...'
        }
        actions={
          wedding ? (
            <div className="flex items-center gap-2">
              <StatusBadge status={String(wedding.status)} />
              {hasPermission('weddings:approve') && wedding.status === 'pending_approval' ? (
                <button
                  type="button"
                  onClick={() => handleQuickApprove('approved')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                >
                  <CheckCircle className="h-3.5 w-3.5" /> Approve Wedding
                </button>
              ) : null}
            </div>
          ) : null
        }
      />

      <div className="flex overflow-x-auto gap-1.5 pb-2 mb-5 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === t.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !payload ? (
        <LoadingSpinner />
      ) : activeTab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Guests Registered" value={Number((payload.metrics as Record<string, number>)?.guestsCount || 0)} />
            <StatCard label="Moi Cards Generated" value={Number((payload.metrics as Record<string, number>)?.cardsCount || 0)} />
            <StatCard label="Bride Side Moi" value={formatINR((payload.metrics as Record<string, number>)?.brideMoiTotal)} tone="brand" />
            <StatCard label="Groom Side Moi" value={formatINR((payload.metrics as Record<string, number>)?.groomMoiTotal)} tone="indigo" />
            <StatCard label="Gift Sponsorship" value={formatINR((payload.metrics as Record<string, number>)?.giftTotal)} tone="emerald" />
            <StatCard label="Travel Sponsorship" value={formatINR((payload.metrics as Record<string, number>)?.travelTotal)} />
            <StatCard label="Collection Assignments" value={Number((payload.metrics as Record<string, number>)?.assignmentsCount || 0)} />
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><span className="text-slate-500">Address:</span> <strong>{String(wedding?.address)}</strong></div>
            <div><span className="text-slate-500">Location:</span> <strong>{String(wedding?.district)}, {String(wedding?.state)} - {String(wedding?.pincode)}</strong></div>
            <div><span className="text-slate-500">Referral Code:</span> <strong>{String(wedding?.referralCodeUsed || 'None')}</strong></div>
            <div><span className="text-slate-500">Approval Remarks:</span> <strong>{String(wedding?.approvalRemarks || '-')}</strong></div>
          </div>
        </div>
      ) : activeTab === 'bride_family' || activeTab === 'groom_family' ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-base font-bold mb-3 capitalize">{activeTab.replace('_', ' ')} Account</h3>
          {(() => {
            const fam = (payload.brideFamily || payload.groomFamily) as Record<string, unknown> | null;
            const totals = payload.totals as { total?: number; count?: number } | undefined;
            if (!fam) return <p className="text-sm text-slate-500">No family account linked to this side yet.</p>;
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div><span className="text-slate-500">Family Code:</span> <strong>{String(fam.familyCode)}</strong></div>
                <div><span className="text-slate-500">Side:</span> <StatusBadge status={String(fam.familySide)} /></div>
                <div><span className="text-slate-500">Family Head:</span> <strong>{String(fam.familyHeadName)}</strong></div>
                <div><span className="text-slate-500">Contact:</span> <strong>{String(fam.contactPersonName)} ({String(fam.phone)})</strong></div>
                <div><span className="text-slate-500">Email:</span> <strong>{String(fam.email)}</strong></div>
                <div><span className="text-slate-500">Approval Status:</span> <StatusBadge status={String(fam.approvalStatus)} /></div>
                <div><span className="text-slate-500">Side Moi Total:</span> <strong>{formatINR(totals?.total)} ({totals?.count || 0} txns)</strong></div>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-5 overflow-x-auto">
          <h3 className="text-sm font-bold text-slate-900 mb-3 capitalize">{activeTab.replace(/_/g, ' ')}</h3>
          <pre className="text-xs bg-slate-50 p-4 rounded-lg border border-slate-200 overflow-x-auto max-h-[500px]">
            {JSON.stringify(
              {
                items: payload.items,
                registries: payload.registries,
                goals: payload.goals,
                contributions: payload.contributions,
                invitations: payload.invitations,
                dispatches: payload.dispatches,
                ledgerEntries: payload.ledgerEntries,
                commissions: payload.commissions,
                moiByCategory: payload.moiByCategory,
                guestRsvp: payload.guestRsvp,
                updatedAt: formatDateTime(String(wedding?.updatedAt)),
              },
              null,
              2
            )}
          </pre>
        </div>
      )}
    </div>
  );
}
