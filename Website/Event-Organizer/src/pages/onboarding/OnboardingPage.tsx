import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatDateTime } from '../../utils/formatters';
import { LoadingSpinner, ErrorState, EmptyState } from '../../components/common/FeedbackStates';
import { StatusBadge } from '../../components/common/StatusBadge';

const ONBOARDING_STAGES = [
  'Referral Submitted',
  'Registration Started',
  'Registration Completed',
  'Documents Submitted',
  'Verification Pending',
  'Verification Completed',
  'Wedding Submitted',
  'Approval Pending',
  'Wedding Approved',
  'Onboarding Completed',
];

export function OnboardingPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOnboarding = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await organizerApi.getOnboarding();
      setItems(data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOnboarding();
  }, [loadOnboarding]);

  if (loading) return <LoadingSpinner label="Loading onboarding tracker..." />;
  if (error) return <ErrorState message={error} onRetry={loadOnboarding} />;
  if (items.length === 0) {
    return (
      <EmptyState
        title="No onboarding journeys yet"
        description="Once families register using your referral code, their 10-stage onboarding progress will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const isRejected = item.currentStageIndex === 0;
        const pct = isRejected ? 0 : Math.round((item.currentStageIndex / item.totalStages) * 100);

        return (
          <div key={item.referralId} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">{item.contactName}</h3>
                  {item.familySide && <StatusBadge status={item.familySide} />}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {item.wedding ? `${item.wedding.weddingCode} — ${item.wedding.title}` : 'Awaiting wedding registration'} • Updated{' '}
                  {formatDateTime(item.lastUpdatedAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={item.status} />
                <span className="text-xs font-semibold text-slate-700">
                  {isRejected ? 'Rejected' : `Stage ${item.currentStageIndex}/${item.totalStages} (${pct}%)`}
                </span>
              </div>
            </div>

            {isRejected ? (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{item.rejectionReason || 'Referral or wedding registration was rejected during review.'}</span>
              </div>
            ) : (
              <div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-3">
                  <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ONBOARDING_STAGES.map((stageName, idx) => {
                    const stepNum = idx + 1;
                    const done = stepNum <= item.currentStageIndex;
                    return (
                      <div
                        key={stageName}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border ${
                          done
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${done ? 'text-emerald-600' : 'text-slate-300'}`} />
                        <span className="truncate">{stageName}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
