import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  Link2,
  MapPin,
  MessageCircle,
  QrCode,
  Share2,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { familyApi, familyLifecycleApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { getRoleDisplayLabel } from '../../constants/roles';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';

interface DashboardData {
  user?: {
    id?: string;
    giftId?: string;
    name?: string;
    email?: string;
    phone?: string;
    avatarUrl?: string;
  } | null;
  eventOwner?: {
    assignmentId?: string;
    role?: string;
    activatedAt?: string;
  } | null;
  lifetimeSummary?: {
    totalGivenMonetary?: number;
    totalGivenCount?: number;
    nonMonetaryGivenCount?: number;
    totalReceivedMonetary?: number;
    totalReceivedCount?: number;
    nonMonetaryReceivedCount?: number;
    relationshipCount?: number;
    eventsConductedCount?: number;
  } | null;
  wedding?: {
    weddingCode?: string;
    eventName?: string;
    brideName?: string;
    groomName?: string;
    honoreeName?: string;
    eventPhotos?: string[];
    weddingDate?: string;
    weddingTime?: string;
    daysRemaining?: number;
    venue?: string;
    status?: string;
  };
  eventType?: { name?: string; code?: string } | string;
  secondFamilyOnboarding?: {
    eligible?: boolean;
    missingSide?: 'bride' | 'groom' | null;
    hasSecondFamily?: boolean;
  };
  invitingFamily?: {
    familyName?: string;
    ownerName?: string;
    familySide?: string;
  };
  collectionQr?: {
    publicSlug?: string;
    status?: string;
  };
  referral?: {
    referralCode?: string;
    targetUrl?: string;
    shareUrl?: string;
  };
  invitationAnalytics?: {
    totalInvitations?: number;
    viewedCount?: number;
    totalContributions?: number;
    totalContributionAmount?: number;
  };
  guestStats?: { totalGuests?: number; confirmedGuests?: number; pendingRsvp?: number; attendedGuests?: number };
  moiStats?: {
    totalCardsGenerated?: number;
    totalCardsAssigned?: number;
    totalCashMoi?: number;
    totalDigitalMoi?: number;
    totalCollection?: number;
  };
  collectorStats?: { totalCollectors?: number; todayCollection?: number };
  giftStats?: { totalGiftContributions?: number; goldCount?: number };
  recentTransactions?: Array<{
    id: string;
    transactionId?: string;
    guestName?: string;
    amount?: number;
    paymentMethod?: string;
    status?: string;
    createdAt?: string;
  }>;
}

export function FamilyDashboardPage() {
  const { role } = useAuth();
  const { familySide } = useTheme();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [generatingRef, setGeneratingRef] = useState(false);
  const [activeEvents, setActiveEvents] = useState<Array<Record<string, unknown>>>([]);
  const [secondFamilyOpen, setSecondFamilyOpen] = useState(false);
  const [secondLookupQuery, setSecondLookupQuery] = useState('');
  const [secondLookupResult, setSecondLookupResult] = useState<any>(null);
  const [secondForm, setSecondForm] = useState({
    familyHeadName: '',
    contactPersonName: '',
    phone: '',
    email: '',
    targetUserId: '',
  });
  const [secondBusy, setSecondBusy] = useState(false);
  const [secondError, setSecondError] = useState('');
  const [secondSuccess, setSecondSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [res, evRes] = await Promise.all([
        familyApi.getDashboard(),
        familyLifecycleApi.getMyActiveEvents().catch(() => []),
      ]);
      setData(res as DashboardData);
      setActiveEvents(Array.isArray(evRes) ? evRes : []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useRealtimeSync(() => {
    load();
  });

  if (loading && !data) return <LoadingSkeleton rows={4} />;
  if (error && !data) return <ErrorState message={error} onRetry={load} />;

  const wedding = data?.wedding || {};
  const guestStats = data?.guestStats || {};
  const moiStats = data?.moiStats || {};
  const collectorStats = data?.collectorStats || {};
  const giftStats = data?.giftStats || {};
  const recentTx = data?.recentTransactions || [];

  const handleLookupSecondUser = async () => {
    if (!secondLookupQuery.trim()) return;
    setSecondError('');
    try {
      const found = await familyApi.lookupPortalUser(secondLookupQuery.trim());
      setSecondLookupResult(found);
      if (found?._id) {
        setSecondForm((f) => ({
          ...f,
          targetUserId: found._id,
          familyHeadName: f.familyHeadName || found.name || '',
          contactPersonName: f.contactPersonName || found.name || '',
        }));
      } else {
        setSecondError('No registered Gift Project user found for that mobile or Gift ID. You can still enter their details below.');
      }
    } catch (err) {
      setSecondError(extractErrorMessage(err));
    }
  };

  const handleOnboardSecondFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecondBusy(true);
    setSecondError('');
    try {
      const res: any = await familyApi.onboardSecondFamily(secondForm);
      setSecondSuccess(res?.message || 'Second family onboarded successfully.');
      setSecondFamilyOpen(false);
      setSecondForm({ familyHeadName: '', contactPersonName: '', phone: '', email: '', targetUserId: '' });
      setSecondLookupResult(null);
      await load();
    } catch (err) {
      setSecondError(extractErrorMessage(err));
    } finally {
      setSecondBusy(false);
    }
  };
  const canShareInvitation = ['bride_family', 'groom_family', 'host_family'].includes(role || '');
  const shareUrl = data?.referral?.targetUrl || data?.referral?.shareUrl || '';
  const eventTitle = wedding.eventName || `${wedding.brideName || 'Bride'} & ${wedding.groomName || 'Groom'}`;
  const eventTypeLabel =
    typeof data?.eventType === 'string'
      ? data.eventType
      : data?.eventType?.name || 'Celebration';
  const invitingFamilyName = data?.invitingFamily?.familyName || getRoleDisplayLabel(role);
  const inviteMessage = `You are cordially invited to ${eventTitle} by ${invitingFamilyName} on ${formatDate(wedding.weddingDate)}${wedding.weddingTime ? ` at ${wedding.weddingTime}` : ''}${wedding.venue ? `, ${wedding.venue}` : ''}.\n\nView Invitation & Send Wishes:\n${shareUrl}`;

  const handleCopyInvite = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt('Copy invitation link:', shareUrl);
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${eventTitle} — Gift Project`, text: inviteMessage, url: shareUrl });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyInvite();
  };

  const handleGenerateReferral = async () => {
    setGeneratingRef(true);
    try {
      const refRes = await familyApi.generateReferral();
      setData((prev) => (prev ? { ...prev, referral: refRes as DashboardData['referral'] } : prev));
      await load();
    } finally {
      setGeneratingRef(false);
    }
  };

  const chartData = [
    { name: 'Cash Moi', amount: moiStats.totalCashMoi || 0 },
    { name: 'Digital Moi', amount: moiStats.totalDigitalMoi || 0 },
    { name: "Today's", amount: collectorStats.todayCollection || 0 },
    { name: 'Gifts', amount: giftStats.totalGiftContributions || 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header matching reference */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#780B2C]">FAMILY DASHBOARD</p>
          <h1 className="text-[28px] leading-tight font-bold tracking-tight text-[#17171C] dark:text-white">Your event</h1>
          <p className="text-sm text-[#64748B] mt-0.5">Manage your event, invitations, collections and gifts in one place.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeEvents.length > 1 && (
            <select
              value={sessionStorage.getItem('family_active_wedding_id') || ''}
              onChange={(e) => {
                sessionStorage.setItem('family_active_wedding_id', e.target.value);
                window.location.reload();
              }}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E8E7E4] text-xs font-semibold"
              aria-label="Switch Active Event"
            >
              {activeEvents.map((ae: any) => {
                const wid = ae.weddingId?._id || ae.weddingId;
                const label = ae.weddingId?.eventName || ae.weddingId?.weddingCode || 'Event';
                return (
                  <option key={String(wid)} value={String(wid)}>
                    {label} ({String(ae.familySide || 'host').toUpperCase()})
                  </option>
                );
              })}
            </select>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-700 text-xs font-semibold text-[#17171C] dark:text-white">
            <Users className="w-3.5 h-3.5 text-[#780B2C]" />
            {getRoleDisplayLabel(role)}
          </span>
          {wedding.status !== 'completed' && wedding.status !== 'cancelled' && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Complete this event and close ordinary collections? Historical records and settlements will be preserved.')) {
                  return;
                }
                await familyLifecycleApi.completeEvent();
                window.location.reload();
              }}
              className="px-3 py-1.5 rounded-xl border border-[#E8E7E4] bg-white hover:bg-[#FAF9F6] text-[#17171C] text-xs font-semibold"
            >
              Complete Event
            </button>
          )}
          <a
            href={import.meta.env.VITE_USER_WEB_URL || 'http://localhost:5176'}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-xl bg-[#075A46] text-white text-xs font-semibold"
          >
            Open User Portal
          </a>
        </div>
      </div>

      {/* Two-Column Deep Maroon + Event Photograph Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#780B2C] to-[#650824] text-white overflow-hidden shadow-md grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-center space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FAF1DC]">
              {eventTypeLabel}
            </span>
            <StatusBadge status={wedding.status || 'upcoming'} />
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold flex items-center gap-2 flex-wrap">
            {wedding.brideName && wedding.groomName ? (
              <>
                <span>{wedding.brideName}</span>
                <Heart className="w-5 h-5 text-[#C9952A] fill-[#C9952A]" />
                <span>{wedding.groomName}</span>
              </>
            ) : (
              <span>{eventTitle}</span>
            )}
          </h2>
          <div className="space-y-1.5 text-sm text-white/90">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#FAF1DC]" />
              <span>{formatDate(wedding.weddingDate)}</span>
              {wedding.daysRemaining !== undefined && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-white/15 text-[#FAF1DC] text-xs font-semibold">
                  {wedding.daysRemaining} Days Left
                </span>
              )}
            </div>
            {wedding.weddingTime && (
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#FAF1DC]" />
                <span>{wedding.weddingTime}</span>
              </div>
            )}
            {wedding.venue && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FAF1DC]" />
                <span>{wedding.venue}</span>
              </div>
            )}
          </div>
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF1DC] text-[#780B2C] text-xs font-bold">
              <Users className="w-3.5 h-3.5" />
              {invitingFamilyName}
            </span>
          </div>
        </div>
        <div className="lg:col-span-5 bg-[#50061C] min-h-[200px] flex items-center justify-center overflow-hidden">
          {wedding.eventPhotos?.[0] ? (
            <img src={wedding.eventPhotos[0]} alt={eventTitle} className="w-full h-full max-h-[280px] object-cover" />
          ) : (
            <div className="p-8 text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-full bg-white/10 flex items-center justify-center">
                <Heart className="w-8 h-8 text-[#FAF1DC]" />
              </div>
              <p className="text-xs text-white/75">{wedding.weddingCode || 'Celebration Event'}</p>
            </div>
          )}
        </div>
      </div>

      {/* 4 Compact Pastel KPI Cards matching reference */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/family/invitations" className="rounded-2xl bg-[#F6E4E8] border border-[#E8E7E4] p-4 hover:shadow-sm transition">
          <Users className="w-5 h-5 text-[#780B2C] mb-1.5" />
          <div className="text-2xl font-bold text-[#17171C]">{formatNumber(data?.invitationAnalytics?.totalInvitations || guestStats.totalGuests || 0)}</div>
          <div className="text-xs font-medium text-[#64748B]">Invites Sent</div>
        </Link>
        <Link to="/family/collections" className="rounded-2xl bg-[#E2F3EB] border border-[#E8E7E4] p-4 hover:shadow-sm transition">
          <Wallet className="w-5 h-5 text-[#075A46] mb-1.5" />
          <div className="text-2xl font-bold text-[#17171C]">{formatCurrency(moiStats.totalCollection)}</div>
          <div className="text-xs font-medium text-[#64748B]">Moi Collected</div>
        </Link>
        <Link to="/family/gold-gifts" className="rounded-2xl bg-[#FAF1DC] border border-[#E8E7E4] p-4 hover:shadow-sm transition">
          <Gift className="w-5 h-5 text-[#C9952A] mb-1.5" />
          <div className="text-2xl font-bold text-[#17171C]">{formatNumber(giftStats.goldCount || 0)}</div>
          <div className="text-xs font-medium text-[#64748B]">Gold Gifts</div>
        </Link>
        <Link to="/family/gifts" className="rounded-2xl bg-[#EEE9F6] border border-[#E8E7E4] p-4 hover:shadow-sm transition">
          <Gift className="w-5 h-5 text-[#5B21B6] mb-1.5" />
          <div className="text-2xl font-bold text-[#17171C]">{formatCurrency(giftStats.totalGiftContributions)}</div>
          <div className="text-xs font-medium text-[#64748B]">Registry Gifts</div>
        </Link>
      </div>

      {/* Permanent Event Owner Identity & Lifetime Gift History Summary (Event Owner Only) */}
      {data?.lifetimeSummary && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 flex items-center gap-4">
            {data.user?.avatarUrl ? (
              <img
                src={data.user.avatarUrl}
                alt={data.user.name || 'Event Owner'}
                className="w-14 h-14 rounded-full object-cover border border-[#E8E7E4] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center text-lg font-bold shrink-0">
                {(data.user?.name || 'EO').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#780B2C]">
                Permanent Event Owner Identity
              </p>
              <h3 className="text-base font-bold text-[#17171C] dark:text-white truncate">
                {data.user?.name || 'Event Owner'}
              </h3>
              <p className="text-xs text-[#64748B] truncate">
                User ID: <span className="font-mono font-semibold text-[#17171C] dark:text-slate-200">{data.user?.giftId || data.user?.id}</span>
                {data.eventOwner?.assignmentId ? ` • Owner ID: ${data.eventOwner.assignmentId.slice(-6).toUpperCase()}` : ''}
              </p>
              <p className="text-xs text-[#64748B] truncate">
                {eventTypeLabel} • {invitingFamilyName}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#075A46]">
                  Lifetime Gift History (Separate from Current Event)
                </p>
                <p className="text-xs text-[#64748B]">
                  Verified permanent account totals across {formatNumber(data.lifetimeSummary.eventsConductedCount || 0)} hosted event(s) and {formatNumber(data.lifetimeSummary.relationshipCount || 0)} person relationship(s).
                </p>
              </div>
              <Link
                to="/family/gift?section=lifetime-given"
                className="px-3 py-1.5 rounded-xl bg-[#780B2C] text-white text-xs font-semibold hover:bg-[#650824]"
              >
                Open Lifetime Gift Hub
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link to="/family/gift?section=lifetime-given" className="rounded-xl bg-[#F6E4E8]/70 dark:bg-rose-950/40 p-3 hover:opacity-90">
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 font-medium">Lifetime Given</p>
                <p className="text-base font-bold text-[#780B2C] dark:text-rose-300">
                  {formatCurrency(data.lifetimeSummary.totalGivenMonetary)}
                </p>
                <p className="text-[10px] text-[#64748B] dark:text-slate-400">{data.lifetimeSummary.totalGivenCount || 0} confirmed</p>
              </Link>
              <Link to="/family/gift?section=lifetime-received" className="rounded-xl bg-[#E2F3EB]/70 dark:bg-emerald-950/40 p-3 hover:opacity-90">
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 font-medium">Lifetime Received</p>
                <p className="text-base font-bold text-[#075A46] dark:text-emerald-300">
                  {formatCurrency(data.lifetimeSummary.totalReceivedMonetary)}
                </p>
                <p className="text-[10px] text-[#64748B]">{data.lifetimeSummary.totalReceivedCount || 0} confirmed</p>
              </Link>
              <Link to="/family/gift?section=relationships" className="rounded-xl bg-[#FAF1DC]/70 p-3 hover:opacity-90">
                <p className="text-[11px] text-[#64748B] font-medium">Relationships</p>
                <p className="text-base font-bold text-[#9A6B11]">
                  {formatNumber(data.lifetimeSummary.relationshipCount || 0)}
                </p>
                <p className="text-[10px] text-[#64748B]">Person-wise ledger</p>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Share Invitation & Collection QR Row (Family Owner Only) */}
      {canShareInvitation && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200 text-xs font-bold">
                  {eventTypeLabel}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-semibold capitalize">
                  {data?.collectionQr?.status || wedding.status || 'Active'}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{eventTitle}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Inviting Family: <span className="font-semibold">{invitingFamilyName}</span>
                {data?.invitingFamily?.ownerName ? ` • Owner: ${data.invitingFamily.ownerName}` : ''}
              </p>
              <p className="text-xs text-slate-500">
                {formatDate(wedding.weddingDate)}{wedding.weddingTime ? ` • ${wedding.weddingTime}` : ''}{wedding.venue ? ` • ${wedding.venue}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <div className="px-3 py-1.5 rounded-xl bg-ivory-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                Invited: {formatNumber(data?.invitationAnalytics?.totalInvitations || 0)}
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-ivory-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                Viewed: {formatNumber(data?.invitationAnalytics?.viewedCount || 0)}
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-ivory-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                Gifts: {formatNumber(data?.invitationAnalytics?.totalContributions || 0)}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {shareUrl ? (
              <>
                <div className="flex-1 min-w-[220px] flex items-center gap-2 px-3 py-2 rounded-xl bg-ivory-50 dark:bg-slate-800 border border-ivory-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 truncate">
                  <Link2 className="w-4 h-4 shrink-0 text-bride-600 dark:text-gold-400" />
                  <span className="truncate">{shareUrl}</span>
                </div>
                <Link
                  to="/family/invitations"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF1DC] text-[#780B2C] border border-[#E8E7E4] text-xs font-bold"
                >
                  <Users className="w-4 h-4" /> Manage Recipients
                </Link>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(inviteMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-ivory-300 dark:border-slate-700 hover:bg-ivory-100 dark:hover:bg-slate-800 text-xs font-semibold"
                >
                  <Copy className="w-4 h-4" /> {copiedLink ? 'Copied!' : 'Copy Link'}
                </button>
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-bride-600 hover:bg-bride-700 text-white text-xs font-bold"
                >
                  <Share2 className="w-4 h-4" /> Share
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gold-400 text-amber-800 dark:text-gold-300 text-xs font-bold"
                >
                  <ExternalLink className="w-4 h-4" /> Preview
                </a>
              </>
            ) : (
              <button
                type="button"
                disabled={generatingRef}
                onClick={handleGenerateReferral}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bride-600 hover:bg-bride-700 text-white text-xs font-bold disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" /> {generatingRef ? 'Generating Invitation Link...' : 'Generate Shareable Invitation Link'}
              </button>
            )}
          </div>
        </div>

          {/* Collection QR Card */}
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-[#17171C] dark:text-white flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#C9952A]" /> Collection QR
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Scan to send blessings &amp; gifts ({invitingFamilyName})
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E2F3EB] text-[#075A46] text-[11px] font-semibold capitalize">
                {data?.collectionQr?.status || 'active'}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF9F6] dark:bg-slate-800 border border-[#E8E7E4] dark:border-slate-700">
              <div className="min-w-0">
                <p className="text-[11px] text-[#64748B]">Public Collection Slug</p>
                <p className="text-xs font-mono font-semibold text-[#17171C] dark:text-white truncate">
                  {data?.collectionQr?.publicSlug || 'Pending QR Activation'}
                </p>
              </div>
              <Link
                to="/family/collections"
                className="px-3 py-1.5 rounded-lg bg-[#075A46] text-white text-xs font-semibold shrink-0"
              >
                View Collections
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions Bar */}
      {canShareInvitation && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-4 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[#C9952A] mr-2">Quick actions</span>
          <Link to="/family/events" className="px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-medium hover:bg-[#FAF9F6]">Manage event</Link>
          <Link to="/family/collectors" className="px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-medium hover:bg-[#FAF9F6]">Add collector</Link>
          <Link to="/family/gifts" className="px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-medium hover:bg-[#FAF9F6]">Update gift registry</Link>
          <Link to="/family/honeymoon" className="px-3 py-1.5 rounded-xl border border-[#E8E7E4] text-xs font-medium hover:bg-[#FAF9F6]">Plan honeymoon</Link>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          to="/family/guests"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm hover:border-gold-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Guests</span>
            <Users className="w-5 h-5 text-bride-600 dark:text-gold-400" />
          </div>
          <div className="text-2xl font-bold mt-2">{formatNumber(guestStats.totalGuests)}</div>
          <div className="text-xs text-slate-500 mt-1">{formatNumber(guestStats.confirmedGuests)} confirmed RSVP</div>
        </Link>

        <Link
          to="/family/collections"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm hover:border-gold-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Moi Collected</span>
            <Wallet className="w-5 h-5 text-gold-500" />
          </div>
          <div className="text-2xl font-bold mt-2">{formatCurrency(moiStats.totalCollection)}</div>
          <div className="text-xs text-slate-500 mt-1">Today: {formatCurrency(collectorStats.todayCollection)}</div>
        </Link>

        <Link
          to="/family/moi-cards"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm hover:border-gold-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Moi Cards (QR)</span>
            <QrCode className="w-5 h-5 text-sky-600" />
          </div>
          <div className="text-2xl font-bold mt-2">
            {formatNumber(moiStats.totalCardsGenerated)} / {formatNumber(moiStats.totalCardsAssigned)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Generated / Assigned</div>
        </Link>

        <Link
          to="/family/gifts"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm hover:border-gold-400 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Gifts & Gold</span>
            <Gift className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold mt-2">{formatCurrency(giftStats.totalGiftContributions)}</div>
          <div className="text-xs text-slate-500 mt-1">{formatNumber(giftStats.goldCount)} gold entries</div>
        </Link>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { to: '/family/guests', label: 'Manage Guests', icon: Users },
          { to: '/family/moi-cards', label: 'Generate Moi Cards', icon: QrCode },
          { to: '/family/collectors', label: 'Moi Collectors', icon: UserCheck },
          { to: '/family/reports', label: 'View Reports', icon: BarChart3 },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.to}
              to={q.to}
              className="flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 hover:border-gold-400 transition shadow-sm"
            >
              <div className="w-9 h-9 rounded-xl bg-gold-50 dark:bg-slate-800 text-gold-600 dark:text-gold-400 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold">{q.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Chart + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm">
          <h2 className="text-base font-bold mb-1">Financial Breakdown</h2>
          <p className="text-xs text-slate-500 mb-4">Cash, Digital, Today & Gifts (₹)</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9DDD0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="amount" fill={familySide === 'groom' ? '#0E5A3E' : '#7A1330'} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold">Recent Moi Collections</h2>
            <Link to="/family/collections" className="text-xs font-semibold text-bride-600 dark:text-gold-400 hover:underline">
              View All
            </Link>
          </div>
          {recentTx.length === 0 ? (
            <EmptyState title="No collections yet" description="Moi transactions recorded by your collectors will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 border-b border-ivory-200 dark:border-slate-800">
                    <th className="pb-2">Guest</th>
                    <th className="pb-2">Method</th>
                    <th className="pb-2">Date</th>
                    <th className="pb-2 text-right">Amount</th>
                    <th className="pb-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-200 dark:divide-slate-800">
                  {recentTx.slice(0, 6).map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 font-medium">{tx.guestName || 'Guest'}</td>
                      <td className="py-3 text-xs text-slate-500">{tx.paymentMethod || 'Cash'}</td>
                      <td className="py-3 text-xs text-slate-500">{formatDateTime(tx.createdAt)}</td>
                      <td className="py-3 text-right font-semibold">{formatCurrency(tx.amount)}</td>
                      <td className="py-3 text-right"><StatusBadge status={tx.status || 'completed'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Dual-Family Second Family Onboarding Banner & Modal */}
      {secondSuccess && (
        <div className="rounded-2xl bg-[#E2F3EB] border border-[#075A46]/30 px-4 py-3 text-xs font-semibold text-[#075A46]">
          {secondSuccess}
        </div>
      )}

      {data?.secondFamilyOnboarding?.eligible && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#C9952A]/60 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAF1DC] text-[#9A6B11] text-[11px] font-bold uppercase">
              Dual-Family Event Setup
            </span>
            <h3 className="text-base font-bold text-[#17171C] dark:text-white">
              Onboard {data.secondFamilyOnboarding.missingSide === 'groom' ? 'Groom' : 'Bride'} Family
            </h3>
            <p className="text-xs text-[#64748B]">
              Link the {data.secondFamilyOnboarding.missingSide === 'groom' ? 'Groom' : 'Bride'} Family representative to this event so they get their own isolated collection QR, invitations, and Moi dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSecondError('');
              setSecondFamilyOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#780B2C] hover:bg-[#650824] text-white text-xs font-semibold"
          >
            Onboard {data.secondFamilyOnboarding.missingSide === 'groom' ? 'Groom' : 'Bride'} Family
          </button>
        </div>
      )}

      {secondFamilyOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-xl my-auto max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold text-[#17171C] dark:text-white min-w-0 truncate">
                Onboard {data?.secondFamilyOnboarding?.missingSide === 'groom' ? 'Groom' : 'Bride'} Family
              </h3>
              <button type="button" onClick={() => setSecondFamilyOpen(false)} className="text-xs font-semibold text-slate-500 shrink-0">
                Close
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={secondLookupQuery}
                onChange={(e) => setSecondLookupQuery(e.target.value)}
                placeholder="Lookup existing user by Mobile or Gift ID (optional)"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
              />
              <button
                type="button"
                onClick={handleLookupSecondUser}
                className="px-3 py-2 rounded-xl bg-[#FAF1DC] text-[#9A6B11] text-xs font-bold shrink-0"
              >
                Verify User
              </button>
            </div>
            {secondLookupResult?._id && (
              <p className="text-xs text-[#075A46] font-semibold">
                Verified Gift Project User: {secondLookupResult.name} ({secondLookupResult.giftId})
              </p>
            )}
            {secondError && <p className="text-xs text-red-600 font-semibold">{secondError}</p>}
            <form onSubmit={handleOnboardSecondFamily} className="space-y-3">
              <input
                type="text"
                required
                value={secondForm.familyHeadName}
                onChange={(e) => setSecondForm((f) => ({ ...f, familyHeadName: e.target.value }))}
                placeholder="Family Head Name *"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
              <input
                type="text"
                value={secondForm.contactPersonName}
                onChange={(e) => setSecondForm((f) => ({ ...f, contactPersonName: e.target.value }))}
                placeholder="Contact Person Name"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
              <input
                type="tel"
                required
                value={secondForm.phone}
                onChange={(e) => setSecondForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="10-digit Mobile Number *"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
              <input
                type="email"
                required
                value={secondForm.email}
                onChange={(e) => setSecondForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="Email Address *"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSecondFamilyOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={secondBusy}
                  className="px-4 py-2 rounded-xl bg-[#780B2C] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {secondBusy ? 'Onboarding...' : 'Confirm & Onboard'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
