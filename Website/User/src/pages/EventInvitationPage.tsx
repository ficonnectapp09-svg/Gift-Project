import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Bookmark, BookmarkCheck, Copy, RefreshCw, Share2 } from 'lucide-react';
import { GiftCheckoutStepper } from '../components/GiftCheckoutStepper';
import { Invitation3DCard } from '../components/Invitation3DCard';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { userApi } from '../services/userApi';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function EventInvitationPage() {
  const { slug: rawSlug = '', token = '' } = useParams();
  const slug = token || rawSlug;
  const [searchParams] = useSearchParams();
  const referralCode = searchParams.get('ref') || '';
  const { user, isAuthenticated } = useAuth();
  const { t } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const checkoutRef = useRef<HTMLDivElement | null>(null);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [saved, setSaved] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [paymentResult, setPaymentResult] = useState<any>(null);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [copied, setCopied] = useState(false);
  const [rsvpState, setRsvpState] = useState('');

  useEffect(() => {
    if (!slug) return;
    try {
      localStorage.setItem(
        'gp_pending_invite',
        JSON.stringify({ slug, referralCode: referralCode || undefined, invitationToken: slug })
      );
    } catch {
      // ignore storage errors
    }
  }, [slug, referralCode]);

  const formatInvitationError = (err: any) => {
    if (!err?.response) {
      return 'Unable to connect. Check your connection and retry.';
    }
    const status = err.response.status;
    const code = err.response?.data?.code;
    const msg = err.response?.data?.message;
    if (status === 400 || code === 'INVALID_INVITATION_INPUT') {
      return msg || 'Invalid or malformed invitation link or code.';
    }
    if (code === 'INVITATION_NOT_PUBLISHED' || status === 403) {
      return msg || 'Invitation access is not permitted.';
    }
    if (code === 'INVITATION_REVOKED' || code === 'PUBLIC_QR_INACTIVE' || code === 'INVITATION_UNAVAILABLE' || status === 410) {
      return msg || 'This invitation link has expired or been revoked by the family.';
    }
    if (code === 'PUBLIC_QR_NOT_FOUND' || status === 404) {
      return msg || 'Invitation not found.';
    }
    if (status === 401) {
      return msg || 'Please sign in to view this invitation.';
    }
    if (status >= 500) {
      return 'The server is temporarily unavailable. Please retry in a moment.';
    }
    return msg || 'Unable to load invitation.';
  };

  const load = useCallback(async (silent = false) => {
    if (!slug) {
      setError('Missing invitation link or event code.');
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    setError('');
    setErrorCode('');
    try {
      const res = await userApi.getPublicEvent(slug, referralCode || undefined);
      setData(res);
    } catch (err: any) {
      if (!silent) {
        setErrorCode(err?.response?.data?.code || '');
        setError(formatInvitationError(err));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [slug, referralCode]);

  useEffect(() => {
    void load(false);
    const onFocus = () => {
      if (!document.hidden) void load(true);
    };
    window.addEventListener('focus', onFocus);
    const interval = window.setInterval(() => {
      if (!document.hidden) void load(true);
    }, 30000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(interval);
    };
  }, [load]);

  const handleRealtime = useCallback(() => {
    void load(true);
  }, [load]);

  useRealtimeSync(isAuthenticated, handleRealtime);

  useEffect(() => {
    if (!isAuthenticated || !slug) return;
    userApi
      .getInvitations()
      .then((res: { savedSlugs?: string[] }) => {
        setSaved(Boolean(res?.savedSlugs?.includes(slug)));
      })
      .catch(() => {});
  }, [isAuthenticated, slug]);

  const handleSaveToggle = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (saved) {
      await userApi.unsaveInvitation(slug);
      setSaved(false);
    } else {
      await userApi.saveInvitation(slug);
      setSaved(true);
    }
  };

  const handleShare = async (channel: 'whatsapp' | 'sms' | 'copy') => {
    const shareUrl = window.location.href;
    if (referralCode) {
      userApi.trackReferral(referralCode, channel).catch(() => {});
    }
    const eventTitle =
      data?.event?.eventStructure === 'dual'
        ? `${data?.event?.brideName} & ${data?.event?.groomName}`
        : data?.event?.honoreeName || data?.event?.eventName || 'Celebration';

    if (channel === 'whatsapp') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(`You are warmly invited to ${eventTitle}: ${shareUrl}`)}`,
        '_blank'
      );
    } else if (channel === 'sms') {
      window.open(`sms:?body=${encodeURIComponent(`Invitation for ${eventTitle}: ${shareUrl}`)}`, '_self');
    } else {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleContributeOrder = async (payload: {
    contributionType: 'money_moi' | 'product_gift' | 'gold_gift' | 'travel_gift';
    metalType?: 'gold' | 'silver';
    targetRecordId?: string;
    amount: number;
    contributorName: string;
    contributorPhone: string;
    familyGroupName?: string;
    notes?: string;
  }) => {
    setSubmitting(true);
    setPaymentError('');
    setPaymentStatusMsg('');

    try {
      const orderRes = await userApi.contributePublic(slug, {
        ...payload,
        idempotencyKey: `WEB-${slug}-${Date.now()}`,
      });

      if (orderRes?.gatewayConfigured && orderRes?.providerKeyId && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: orderRes.providerKeyId,
          amount: orderRes.amountInPaise,
          currency: orderRes.currency || 'INR',
          name: 'Gift Project',
          description: `${payload.contributionType.replace('_', ' ')} — ${slug}`,
          order_id: orderRes.providerOrderId,
          prefill: {
            name: payload.contributorName,
            contact: payload.contributorPhone,
            email: user?.email || undefined,
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verified = await userApi.verifyPayment(slug, {
                providerOrderId: response.razorpay_order_id,
                providerPaymentId: response.razorpay_payment_id,
                providerSignature: response.razorpay_signature,
              });
              setPaymentResult({ ...orderRes, status: 'completed', verified });
              setPaymentStatusMsg('Payment verified and confirmed! Your digital receipt is ready.');
              load();
            } catch (verifyErr: any) {
              setPaymentError(verifyErr?.response?.data?.message || 'Payment verification failed');
            }
          },
          modal: {
            ondismiss: () => {
              setPaymentStatusMsg('Payment window closed. Your order remains pending until completed.');
            },
          },
        });
        rzp.open();
      } else {
        setPaymentResult(orderRes);
        setPaymentStatusMsg(
          'Contribution order initiated (pending payment gateway configuration). Receipt will be finalized once verified by backend.'
        );
      }
    } catch (err: any) {
      setPaymentError(err?.response?.data?.message || 'Unable to initiate contribution');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-16 text-center text-sm text-slate-500 dark:text-slate-400">{t('loading')}</div>;
  }

  if (error && !data) {
    return (
      <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-16 text-center space-y-4">
        <p className="text-red-600 dark:text-red-400 font-semibold">{error}</p>
        <div className="flex flex-wrap justify-center gap-3">
          {errorCode === 'ORGANIZER_REFERRAL_CODE' && (
            <Link
              to={`/events/register?ref=${encodeURIComponent(slug)}`}
              className="px-4 py-2 rounded-xl bg-[#075A46] text-white text-xs font-semibold"
            >
              Register Event with Code
            </Link>
          )}
          <button type="button" onClick={() => void load(false)} className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold">
            {t('retry')}
          </button>
          <Link to="/" className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  const qr = data?.qr;

  return (
    <div className="w-full max-w-none min-w-0 px-4 sm:px-5 lg:px-6 2xl:px-8 py-8 space-y-8">
      {/* Interactive 3D Invitation */}
      <Invitation3DCard
        data={data}
        isAuthenticated={isAuthenticated}
        onSelectGiftTab={() => checkoutRef.current?.scrollIntoView({ behavior: 'smooth' })}
      />

      {/* Family Theme & Referring Member Banner */}
      {(data?.referringMember || data?.familyTheme) && (
        <div
          className="rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-2"
          style={{
            borderColor: data?.familyTheme?.primary || '#780B2C',
            backgroundColor: data?.familyTheme?.accent === 'emerald' ? 'rgba(6,95,70,0.08)' : 'rgba(120,11,44,0.06)',
          }}
        >
          <div>
            <p className="text-xs font-bold" style={{ color: data?.familyTheme?.primary || '#780B2C' }}>
              {data?.familyTheme?.label || 'Inviting Family'}
              {data?.referringMember?.memberName ? ` • Invited by ${data.referringMember.memberName}` : ''}
            </p>
            {data?.invitation?.eventMessage && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{data.invitation.eventMessage}</p>
            )}
          </div>
          <a
            href={`marriagemoi://invite/${encodeURIComponent(slug)}${referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ''}`}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold text-white"
            style={{ backgroundColor: data?.familyTheme?.primary || '#780B2C' }}
          >
            Open in Gift Project App
          </a>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSaveToggle}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            {saved ? <BookmarkCheck className="w-4 h-4 text-rose-700" /> : <Bookmark className="w-4 h-4" />}
            {saved ? t('savedEvent') : t('saveEvent')}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!isAuthenticated) {
                navigate('/login', { state: { from: location } });
                return;
              }
              await userApi.rsvpInvitation(slug, 'accepted', 1);
              setRsvpState('accepted');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
              rsvpState === 'accepted'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {rsvpState === 'accepted' ? 'Attending ✓' : 'Accept'}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!isAuthenticated) {
                navigate('/login', { state: { from: location } });
                return;
              }
              await userApi.rsvpInvitation(slug, 'maybe', 1);
              setRsvpState('maybe');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
              rsvpState === 'maybe'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {rsvpState === 'maybe' ? 'Maybe ✓' : 'Maybe'}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!isAuthenticated) {
                navigate('/login', { state: { from: location } });
                return;
              }
              await userApi.rsvpInvitation(slug, 'declined', 1);
              setRsvpState('declined');
            }}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border ${
              rsvpState === 'declined'
                ? 'bg-rose-600 text-white border-rose-600'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            {rsvpState === 'declined' ? 'Declined' : 'Decline'}
          </button>
          <button
            type="button"
            onClick={() => handleShare('whatsapp')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Share2 className="w-3.5 h-3.5" /> {t('shareWhatsApp')}
          </button>
          <button
            type="button"
            onClick={() => handleShare('copy')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            <Copy className="w-3.5 h-3.5" /> {copied ? 'Copied!' : t('copyLink')}
          </button>
        </div>
        <button
          type="button"
          onClick={() => void load(false)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
        >
          <RefreshCw className="w-3.5 h-3.5" /> {t('liveSync')}
        </button>
      </div>

      {/* Private Previous Gift Relationship */}
      {isAuthenticated && data?.previousGiftRelationship && (
        <div className="rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
              Previous Gift Relationship (Private to You)
            </h3>
            <Link to="/relationships" className="text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline">
              View Complete History
            </Link>
          </div>
          <p className="text-xs text-amber-900 dark:text-amber-100">
            <span className="font-semibold">{data.previousGiftRelationship.previousContributorName}</span> previously contributed{' '}
            <span className="font-bold">
              ₹{Number(data.previousGiftRelationship.totalConfirmedMonetary || 0).toLocaleString('en-IN')}
            </span>{' '}
            across {data.previousGiftRelationship.contributionCount} confirmed gift(s) to your event(s).
          </p>
        </div>
      )}

      {!isAuthenticated && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 dark:text-slate-300">
            Sign in to privately view any verified previous gift relationship with this inviting family.
          </span>
          <Link to="/login" state={{ from: location }} className="px-3.5 py-1.5 rounded-lg bg-rose-700 text-white font-semibold">
            Sign In
          </Link>
        </div>
      )}

      {/* Checkout & QR */}
      <div ref={checkoutRef} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <GiftCheckoutStepper
            data={data}
            user={user}
            submitting={submitting}
            paymentStatusMsg={paymentStatusMsg}
            paymentError={paymentError}
            paymentResult={paymentResult}
            onSubmitOrder={handleContributeOrder}
          />
        </div>

        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-6 shadow-sm flex flex-col items-center text-center space-y-4 h-fit">
          <h3 className="font-bold text-sm">Authorized Family Collection QR</h3>
          <div className="p-4 bg-white rounded-2xl border border-slate-200">
            <QRCodeSVG value={window.location.href} size={170} />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">QR ID: {qr?.qrCodeId}</p>
          <Link to="/scan" className="text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline">
            Scan Another Event QR
          </Link>
        </div>
      </div>
    </div>
  );
}
