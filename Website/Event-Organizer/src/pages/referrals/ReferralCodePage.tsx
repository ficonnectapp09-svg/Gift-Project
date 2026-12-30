import { useCallback, useEffect, useState } from 'react';
import { Copy, Share2, Check, QrCode, Users, CheckCircle2, Clock } from 'lucide-react';
import { organizerApi } from '../../services/organizerApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../utils/formatters';
import { LoadingSpinner, ErrorState } from '../../components/common/FeedbackStates';
import { StatusBadge } from '../../components/common/StatusBadge';

export function ReferralCodePage() {
  const { showToast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await organizerApi.getReferralCode();
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedCode(true);
    showToast(`${label} copied to clipboard`, 'success');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleShare = async () => {
    if (!data?.referralLink) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Register Your Event on Gift Project',
          text: `Use my referral code ${data.referralCode} when registering your family wedding.`,
          url: data.referralLink,
        });
      } catch {
        // user cancelled share
      }
    } else {
      await copyText(data.referralLink, 'Referral link');
    }
  };

  if (loading) return <LoadingSpinner label="Loading referral code..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Your Unique Referral Code</h2>
          </div>
          <p className="text-xs text-slate-600">
            Share this backend-assigned referral code or link with bride and groom families. Attribution is validated automatically by the platform upon registration.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-4 rounded-2xl bg-brand-50/70 border border-brand-200">
            <div className="flex-1">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-brand-700">Referral Code</p>
              <p className="text-2xl font-mono font-bold text-slate-900 mt-0.5">{data?.referralCode}</p>
            </div>
            <button
              onClick={() => void copyText(data?.referralCode || '', 'Referral code')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
            >
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>Copy Code</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Shareable Referral Link</label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                readOnly
                value={data?.referralLink || ''}
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono text-slate-700"
              />
              <button
                onClick={() => void copyText(data?.referralLink || '', 'Referral link')}
                className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 shrink-0"
              >
                Copy Link
              </button>
              <button
                onClick={() => void handleShare()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Users className="w-3.5 h-3.5" /> Total Referrals
              </div>
              <p className="text-xl font-bold text-slate-900 mt-1">{data?.stats?.totalCount ?? 0}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> Qualified
              </div>
              <p className="text-xl font-bold text-emerald-900 mt-1">{data?.stats?.qualifiedCount ?? 0}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="flex items-center gap-1.5 text-xs text-amber-700">
                <Clock className="w-3.5 h-3.5" /> In Progress
              </div>
              <p className="text-xl font-bold text-amber-900 mt-1">{data?.stats?.pendingCount ?? 0}</p>
            </div>
          </div>
        </div>

        {/* QR Code */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center justify-center text-center">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Referral QR Code</h3>
          {data?.qrCodeDataUrl ? (
            <img src={data.qrCodeDataUrl} alt="Referral QR Code" className="w-52 h-52 rounded-xl border border-slate-200 p-2 bg-white" />
          ) : null}
          <p className="text-xs text-slate-500 mt-3">
            Families can scan this QR code to open your attributed registration link.
          </p>
        </div>
      </div>

      {/* Recent Referral Usage */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900 mb-4">Referral Registration History</h3>
        {(data?.recentRegistrations || []).length === 0 ? (
          <p className="text-xs text-slate-500">No families have registered using your referral code yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recentRegistrations.map((r: any) => (
              <div key={r._id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-900">{r.referredContactName || r.referredEmail || 'Referred Family'}</p>
                  <p className="text-xs text-slate-500">
                    {r.weddingId ? `${r.weddingId.weddingCode} (${r.weddingId.brideName} & ${r.weddingId.groomName})` : 'Pending wedding creation'} •{' '}
                    {formatDate(r.createdAt)}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
