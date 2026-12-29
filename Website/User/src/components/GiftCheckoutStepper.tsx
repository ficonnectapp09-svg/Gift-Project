import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coins, Gift, HeartHandshake, Plane, ShieldAlert } from 'lucide-react';

interface GiftCheckoutStepperProps {
  data: any;
  user: any;
  submitting: boolean;
  paymentStatusMsg: string;
  paymentError: string;
  paymentResult: any;
  onSubmitOrder: (payload: {
    contributionType: 'money_moi' | 'product_gift' | 'gold_gift' | 'travel_gift';
    metalType?: 'gold' | 'silver';
    targetRecordId?: string;
    amount: number;
    contributorName: string;
    contributorPhone: string;
    familyGroupName?: string;
    notes?: string;
  }) => Promise<void>;
}

export function GiftCheckoutStepper({
  data,
  user,
  submitting,
  paymentStatusMsg,
  paymentError,
  paymentResult,
  onSubmitOrder,
}: GiftCheckoutStepperProps) {
  const [step, setStep] = useState(1);
  const [kind, setKind] = useState<'money_moi' | 'product_gift' | 'gold_gift' | 'travel_gift'>('money_moi');
  const [metalType, setMetalType] = useState<'gold' | 'silver'>('gold');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [amount, setAmount] = useState('501');
  const [contributorName, setContributorName] = useState('');
  const [contributorPhone, setContributorPhone] = useState('');
  const [familyGroupName, setFamilyGroupName] = useState('');
  const [notes, setNotes] = useState('');
  const [validationMsg, setValidationMsg] = useState('');

  useEffect(() => {
    if (user) {
      setContributorName((p) => p || user.name || '');
      setContributorPhone((p) => p || user.phone || '');
      setFamilyGroupName((p) => p || user.familyName || '');
    }
  }, [user]);

  const giftPlans = data?.giftPlans || [];
  const travelPlans = data?.travelPlans || [];
  const goldRate22k = (data?.goldRates || []).find((r: any) => r.purity === '22k') || data?.goldRates?.[0];

  const categories = [
    { id: 'money_moi', label: 'Money Moi', desc: 'Traditional cash blessing', icon: HeartHandshake },
    { id: 'product_gift', label: 'Product Gift', desc: 'Sponsor family wishlist items', icon: Gift },
    { id: 'gold_gift', label: 'Gold / Silver', desc: 'Precious metal gift sponsorship', icon: Coins },
    { id: 'travel_gift', label: 'Travel Gift', desc: 'Sponsor honeymoon / travel goals', icon: Plane },
  ] as const;

  const numericAmount = Number(amount);
  const cleanPhone = contributorPhone.replace(/\D/g, '');
  const needsPlan =
    (kind === 'product_gift' && giftPlans.length > 0 && !selectedPlanId) ||
    (kind === 'travel_gift' && travelPlans.length > 0 && !selectedPlanId);

  const getValidationError = (): string | null => {
    if (user?.isDemo) return 'Demo accounts cannot initiate live payments. Sign in with a real account to pay.';
    if (needsPlan) return 'Please select a gift or travel plan in Step 2.';
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return 'Please enter a valid positive INR amount.';
    if (contributorName.trim().length < 2) return 'Please enter your full name (at least 2 characters).';
    if (cleanPhone.length < 7 || cleanPhone.length > 15) return 'Please enter a valid mobile number (7–15 digits).';
    return null;
  };

  const inlineError = getValidationError();

  const handleProceed = async () => {
    const err = getValidationError();
    if (err) {
      setValidationMsg(err);
      return;
    }
    setValidationMsg('');
    await onSubmitOrder({
      contributionType: kind,
      metalType: kind === 'gold_gift' ? metalType : undefined,
      targetRecordId: selectedPlanId || undefined,
      amount: numericAmount,
      contributorName: contributorName.trim(),
      contributorPhone: contributorPhone.trim(),
      familyGroupName: familyGroupName.trim() || undefined,
      notes: notes.trim() || undefined,
    });
  };

  const selectedPlanObj =
    kind === 'product_gift'
      ? giftPlans.find((g: any) => g._id === selectedPlanId)
      : kind === 'travel_gift'
        ? travelPlans.find((t: any) => t._id === selectedPlanId)
        : null;

  const eventTitle =
    data?.event?.eventStructure === 'dual'
      ? `${data?.event?.brideName} & ${data?.event?.groomName}`
      : data?.event?.honoreeName || data?.event?.eventName || 'Event';

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-800 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Send Gift — Step {step} of 5</h2>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s)}
              className={`w-7 h-7 rounded-full text-xs font-bold ${
                step === s
                  ? 'bg-rose-700 text-white'
                  : step > s
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {user?.isDemo && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Demo Login active: live payments are disabled in Demo mode.
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 1: Select Gift Category</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const selected = kind === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setKind(cat.id);
                    setSelectedPlanId('');
                    setStep(cat.id === 'product_gift' || cat.id === 'travel_gift' || cat.id === 'gold_gift' ? 2 : 3);
                  }}
                  className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition ${
                    selected
                      ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                      : 'border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold">{cat.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{cat.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 2: Select Gift Plan / Metal</p>
          {kind === 'product_gift' && (
            giftPlans.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No specific product plans listed; you can contribute a general product gift in Step 3.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {giftPlans.map((g: any) => {
                  const remaining = Math.max(0, (g.targetAmount || 0) - (g.confirmedAmount || 0));
                  return (
                    <button
                      key={g._id}
                      type="button"
                      onClick={() => {
                        setSelectedPlanId(g._id);
                        if (remaining > 0) setAmount(String(remaining));
                        setStep(3);
                      }}
                      className={`p-3.5 rounded-xl border text-left text-xs ${
                        selectedPlanId === g._id
                          ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/40'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p className="font-bold text-sm">{g.productId?.name || g.registryCode}</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Target: ₹{g.targetAmount} • Confirmed: ₹{g.confirmedAmount || 0} • Remaining: ₹{remaining}
                      </p>
                    </button>
                  );
                })}
              </div>
            )
          )}
          {kind === 'travel_gift' && (
            travelPlans.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No travel goals listed; you can contribute a general travel blessing in Step 3.</p>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {travelPlans.map((tp: any) => {
                  const remaining = Math.max(0, (tp.targetAmount || 0) - (tp.confirmedEligibleAmount || 0));
                  return (
                    <button
                      key={tp._id}
                      type="button"
                      onClick={() => {
                        setSelectedPlanId(tp._id);
                        if (remaining > 0) setAmount(String(remaining));
                        setStep(3);
                      }}
                      className={`p-3.5 rounded-xl border text-left text-xs ${
                        selectedPlanId === tp._id
                          ? 'border-rose-700 bg-rose-50 dark:bg-rose-950/40'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <p className="font-bold text-sm">{tp.title} ({tp.destination})</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-1">Remaining: ₹{remaining}</p>
                    </button>
                  );
                })}
              </div>
            )
          )}
          {kind === 'gold_gift' && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
              <div className="flex gap-2">
                {(['gold', 'silver'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetalType(m)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold capitalize ${
                      metalType === m ? 'bg-amber-600 text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {metalType === 'gold' && goldRate22k && (
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  Live {goldRate22k.purity} Gold Rate: ₹{goldRate22k.ratePerGram}/g
                </p>
              )}
            </div>
          )}
          {kind === 'money_moi' && <p className="text-xs text-slate-500 dark:text-slate-400">Money Moi requires no plan selection.</p>}
          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(1)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">Back</button>
            <button type="button" onClick={() => setStep(3)} className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold">Continue</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 3: Enter Gift Amount (INR)</p>
          <div className="flex flex-wrap gap-2">
            {[501, 1001, 2001, 5001, 10001].map((qa) => (
              <button
                key={qa}
                type="button"
                onClick={() => setAmount(String(qa))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border ${
                  amount === String(qa)
                    ? 'bg-rose-700 text-white border-rose-700'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                ₹{qa}
              </button>
            ))}
          </div>
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter custom amount in INR"
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-lg font-bold"
          />
          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(2)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">Back</button>
            <button type="button" onClick={() => setStep(4)} className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold">Continue</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 4: Contributor Details</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={contributorName}
              onChange={(e) => setContributorName(e.target.value)}
              placeholder="Your Full Name *"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <input
              type="tel"
              value={contributorPhone}
              onChange={(e) => setContributorPhone(e.target.value)}
              placeholder="Mobile Number *"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <input
            type="text"
            value={familyGroupName}
            onChange={(e) => setFamilyGroupName(e.target.value)}
            placeholder="Family / Village Name (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Wishes or Blessings (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => setStep(3)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">Back</button>
            <button type="button" onClick={() => setStep(5)} className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold">Review &amp; Pay</button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step 5: Review &amp; Pay</p>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
            <p><span className="text-slate-500 dark:text-slate-400">Event:</span> <span className="font-bold">{eventTitle}</span></p>
            <p><span className="text-slate-500 dark:text-slate-400">Recipient Family:</span> <span className="font-semibold">{data?.invitingFamily?.familyHeadName || data?.qr?.familySide}</span></p>
            <p><span className="text-slate-500 dark:text-slate-400">Category:</span> <span className="font-semibold capitalize">{kind.replace('_', ' ')}</span></p>
            {selectedPlanObj && <p><span className="text-slate-500 dark:text-slate-400">Plan:</span> <span className="font-semibold">{selectedPlanObj.productId?.name || selectedPlanObj.title}</span></p>}
            <p><span className="text-slate-500 dark:text-slate-400">Contributor:</span> <span className="font-semibold">{contributorName} ({contributorPhone})</span></p>
            <p className="text-base font-extrabold pt-1 text-rose-700 dark:text-rose-400">Payable Amount: ₹{Number(amount || 0).toLocaleString('en-IN')}</p>
          </div>

          {(validationMsg || inlineError || paymentError) && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
              {paymentError || validationMsg || inlineError}
            </div>
          )}

          {paymentStatusMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {paymentStatusMsg}
              </p>
              {paymentResult?.transactionId && <p>Reference: {paymentResult.transactionId}</p>}
            </div>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(4)} className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold">
              Back
            </button>
            <button
              type="button"
              onClick={handleProceed}
              disabled={submitting}
              className="flex-1 py-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-sm font-bold disabled:opacity-50"
            >
              {submitting ? 'Initiating Payment...' : `Proceed to Gift — ₹${amount || 0}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
