import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Gift, HeartHandshake, MapPin, Calendar, Share2, Sparkles, Coins, Plane } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { ENDPOINTS } from '../../constants/endpoints';

export function PublicGreetingPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contributionType, setContributionType] = useState<'money_moi' | 'product_gift' | 'gold_gift' | 'travel_gift'>('money_moi');
  const [contributorName, setContributorName] = useState('');
  const [contributorPhone, setContributorPhone] = useState('');
  const [familyGroupName, setFamilyGroupName] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiClient
      .get(ENDPOINTS.PUBLIC.EVENT_GREETING(slug))
      .then((res) => setData(res.data.data))
      .catch(() => setError('This event greeting link is unavailable or inactive.'))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !contributorName.trim() || Number(amount) <= 0) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post(ENDPOINTS.PUBLIC.CONTRIBUTE(slug), {
        contributorName: contributorName.trim(),
        contributorPhone: contributorPhone.trim() || undefined,
        familyGroupName: familyGroupName.trim() || undefined,
        contributionType,
        amount: Number(amount),
        idempotencyKey: `PUB-${slug}-${Date.now()}`,
      });
      setReceipt(res.data.data);
    } catch {
      setError('Unable to initiate contribution right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#FAF5EE] flex items-center justify-center text-sm text-[#614A52]">Loading celebration greeting...</div>;
  }

  if (error || !data) {
    return <div className="min-h-screen bg-[#FAF5EE] flex items-center justify-center p-6 text-center text-sm text-rose-700">{error || 'Event not found'}</div>;
  }

  const event = data.event || {};
  const title =
    event.eventStructure === 'dual'
      ? `${event.brideName || 'Bride'} & ${event.groomName || 'Groom'}`
      : event.honoreeName || event.eventName || 'Family Celebration';

  return (
    <div className="min-h-screen bg-[#FAF5EE] text-[#241419] py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="rounded-3xl bg-gradient-to-br from-[#6E102B] to-[#4F081D] text-white p-6 md:p-8 shadow-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium text-[#FDE68A]">
            <Sparkles className="w-3.5 h-3.5" />
            {event.eventName || 'Celebration'} • {data.qr?.familySide?.toUpperCase()} SIDE
          </div>
          <h1 className="text-3xl font-bold mt-3">{title}</h1>
          {data.invitingFamily?.familyHeadName && (
            <p className="text-sm text-[#F5D8E0] mt-1">
              Invited by {data.invitingFamily.familyHeadName}
              {data.invitingFamily.city ? ` • ${data.invitingFamily.city}` : ''}
            </p>
          )}
          <p className="text-sm text-white/90 mt-4">
            {event.greetingConfig?.message || data.eventType?.greetingTemplate || 'We warmly invite your blessings and presence.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-xs text-[#FDE68A]">
            {event.weddingDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {new Date(event.weddingDate).toLocaleDateString()} {event.weddingTime || ''}
              </span>
            )}
            {event.venue && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {event.venue}{event.district ? `, ${event.district}` : ''}
              </span>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(window.location.href)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium"
            >
              <Share2 className="w-3.5 h-3.5" /> Share Greeting Link
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { id: 'money_moi', label: 'Money Moi', icon: HeartHandshake },
            { id: 'product_gift', label: 'Product Gift', icon: Gift },
            { id: 'gold_gift', label: 'Gold Gift', icon: Coins },
            { id: 'travel_gift', label: 'Travel Gift', icon: Plane },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = contributionType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setContributionType(opt.id as typeof contributionType)}
                className={`p-3 rounded-2xl border text-left transition ${
                  active ? 'bg-[#7A1330] text-white border-[#7A1330]' : 'bg-white border-[#E9DDD0] text-[#241419]'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <div className="text-xs font-semibold">{opt.label}</div>
              </button>
            );
          })}
        </div>

        {receipt ? (
          <div className="bg-white rounded-2xl border border-emerald-200 p-6 space-y-2">
            <div className="text-sm font-bold text-emerald-700">Contribution Initiated (Pending Payment Verification)</div>
            <div className="text-xs text-slate-600">Transaction Reference: {receipt.transactionId}</div>
            <div className="text-xs text-slate-600">Order Reference: {receipt.providerOrderId}</div>
            <p className="text-xs text-slate-500">
              Final confirmation is recorded once the payment provider webhook verifies settlement.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E9DDD0] p-6 space-y-4">
            <h2 className="text-lg font-bold">Send Your Blessings &amp; Contribution</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                className="border border-[#E9DDD0] rounded-xl px-3 py-2 text-sm"
                placeholder="Your Full Name"
                value={contributorName}
                onChange={(e) => setContributorName(e.target.value)}
                required
              />
              <input
                className="border border-[#E9DDD0] rounded-xl px-3 py-2 text-sm"
                placeholder="Mobile Number (optional)"
                value={contributorPhone}
                onChange={(e) => setContributorPhone(e.target.value)}
              />
              <input
                className="border border-[#E9DDD0] rounded-xl px-3 py-2 text-sm"
                placeholder="Family / Group Name (optional)"
                value={familyGroupName}
                onChange={(e) => setFamilyGroupName(e.target.value)}
              />
              <input
                type="number"
                min="1"
                className="border border-[#E9DDD0] rounded-xl px-3 py-2 text-sm"
                placeholder="Amount (INR)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-[#7A1330] text-white text-sm font-semibold hover:bg-[#5B0B22] disabled:opacity-60"
            >
              {submitting ? 'Initiating...' : 'Proceed to Contribute'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
