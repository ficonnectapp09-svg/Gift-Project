import React, { useMemo, useState } from 'react';
import { CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { collectorApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

interface VerifiedCard {
  cardId: string;
  cardCode?: string;
  serialNumber?: string;
  qrToken: string;
  familySide: string;
  guestId?: string;
  guestName?: string;
}

interface ConfirmedTx {
  id: string;
  transactionId: string;
  guestName: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

export function CollectorScanPage() {
  const { showToast } = useToast();
  const [qrToken, setQrToken] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState<VerifiedCard | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi'>('cash');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedTx | null>(null);
  const [error, setError] = useState('');

  const idempotencyKey = useMemo(
    () => `web-moi-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [verified]
  );

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setVerifying(true);
    try {
      const res = (await collectorApi.verifyQrToken(qrToken.trim())) as VerifiedCard;
      setVerified(res);
      showToast('QR card verified & authorized', 'success');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmitMoi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verified) return;
    setError('');
    setSubmitting(true);
    try {
      const res = (await collectorApi.submitCollection(
        {
          qrToken: verified.qrToken,
          cardId: verified.cardId,
          guestId: verified.guestId,
          amount: Number(amount),
          paymentMethod,
          transactionReference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
        },
        idempotencyKey
      )) as ConfirmedTx;
      setConfirmed(res);
      showToast('Moi collection confirmed', 'success');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setQrToken('');
    setVerified(null);
    setConfirmed(null);
    setAmount('');
    setReference('');
    setNotes('');
    setError('');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">QR Scanner & Moi Collection</h1>
        <p className="text-sm text-slate-500">Backend-verified card validation with duplicate-safe submission</p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 p-4 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {confirmed ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 p-8 text-center shadow-lg space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="text-3xl font-bold">{formatCurrency(confirmed.amount)}</div>
          <div className="text-sm font-semibold text-emerald-600">Moi Collection Confirmed</div>
          <div className="text-xs text-slate-500 space-y-1">
            <div>Guest: <strong>{confirmed.guestName}</strong></div>
            <div>Transaction ID: <strong className="font-mono">{confirmed.transactionId}</strong></div>
            <div>Date: {formatDateTime(confirmed.createdAt)}</div>
          </div>
          <button
            onClick={resetFlow}
            className="mt-4 px-6 py-2.5 rounded-xl bg-bride-600 text-white text-sm font-semibold"
          >
            Scan Next Card
          </button>
        </div>
      ) : !verified ? (
        <form onSubmit={handleVerify} className="rounded-3xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="rounded-2xl border-2 border-dashed border-gold-400 bg-bride-900 text-white p-8 text-center">
            <QrCode className="w-14 h-14 mx-auto text-gold-400 mb-3" />
            <div className="font-bold">Verify Moi QR Card Token</div>
            <p className="text-xs text-white/75 mt-1">
              Scan or enter the card serial / QR token below to validate wedding & family side
            </p>
          </div>
          <input
            required
            value={qrToken}
            onChange={(e) => setQrToken(e.target.value)}
            placeholder="Enter QR token or serial (e.g., BRIDE-001)"
            className="w-full px-4 py-3 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
          />
          <button
            type="submit"
            disabled={verifying}
            className="w-full py-3 rounded-xl bg-bride-600 hover:bg-bride-700 text-white font-semibold text-sm flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            {verifying ? 'Verifying with Backend...' : 'Verify QR Card'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmitMoi} className="rounded-3xl bg-white dark:bg-slate-900 border border-ivory-300 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Verified Guest</div>
              <div className="text-base font-bold">{verified.guestName || 'Wedding Guest'}</div>
              <div className="text-xs text-slate-500">Card: {verified.serialNumber || verified.cardCode} • {verified.familySide.toUpperCase()}</div>
            </div>
            <button type="button" onClick={resetFlow} className="text-xs font-semibold text-slate-500 hover:underline">
              Change Card
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {[501, 1001, 2001, 5001].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setAmount(String(amt))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                  amount === String(amt)
                    ? 'bg-bride-600 text-white border-bride-600'
                    : 'bg-ivory-100 dark:bg-slate-800 border-ivory-300 dark:border-slate-700'
                }`}
              >
                ₹{amt}
              </button>
            ))}
          </div>

          <input
            type="number"
            required
            min={1}
            placeholder="Collection Amount (₹) *"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setPaymentMethod('cash')}
              className={`py-2.5 rounded-xl border text-sm font-semibold ${
                paymentMethod === 'cash'
                  ? 'bg-bride-600 text-white border-bride-600'
                  : 'bg-ivory-50 dark:bg-slate-800 border-ivory-300 dark:border-slate-700'
              }`}
            >
              Cash Moi
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('upi')}
              className={`py-2.5 rounded-xl border text-sm font-semibold ${
                paymentMethod === 'upi'
                  ? 'bg-bride-600 text-white border-bride-600'
                  : 'bg-ivory-50 dark:bg-slate-800 border-ivory-300 dark:border-slate-700'
              }`}
            >
              UPI / Digital
            </button>
          </div>

          {paymentMethod === 'upi' && (
            <input
              required
              placeholder="UPI / Transaction Reference *"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
            />
          )}

          <input
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-ivory-300 dark:border-slate-700 bg-ivory-50 dark:bg-slate-800 text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
          >
            {submitting ? 'Submitting...' : 'Confirm & Submit Moi'}
          </button>
        </form>
      )}
    </div>
  );
}
