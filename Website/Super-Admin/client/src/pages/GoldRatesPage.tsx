import React, { useEffect, useState } from 'react';
import { goldGiftsApi } from '../api/modules';
import { useToast } from '../context/ToastContext';

interface GoldRateItem {
  _id: string;
  purity: string;
  ratePerGram: number;
  ratePerSovereign: number;
  source: string;
  effectiveAt: string;
}

export function GoldRatesPage() {
  const { notify } = useToast();
  const [rates, setRates] = useState<GoldRateItem[]>([]);
  const [gifts, setGifts] = useState<Array<Record<string, unknown>>>([]);
  const [purity, setPurity] = useState<'22k' | '24k' | '18k'>('22k');
  const [ratePerGram, setRatePerGram] = useState('');
  const [source, setSource] = useState('IBJA / Verified Market Feed');

  const load = async () => {
    try {
      const [rateRes, giftList] = await Promise.all([goldGiftsApi.rates(), goldGiftsApi.list()]);
      setRates(Array.isArray(rateRes?.data) ? rateRes.data : []);
      setGifts(Array.isArray(giftList) ? giftList : []);
    } catch {
      notify('Failed to load gold rates & gifts', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveRate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await goldGiftsApi.setRate({ purity, ratePerGram: Number(ratePerGram), source });
      notify('Verified gold rate updated (1 sovereign = 8g)', 'success');
      setRatePerGram('');
      await load();
    } catch {
      notify('Failed to update gold rate', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Gold Rates &amp; Gold Gifts</h1>
        <p className="text-sm text-slate-600">
          Manage verified gold market rates (1 sovereign = 8 grams) and audit monetary/physical gold gifts.
        </p>
      </div>

      <form onSubmit={handleSaveRate} className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-4">
        <select
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          value={purity}
          onChange={(e) => setPurity(e.target.value as '22k' | '24k' | '18k')}
        >
          <option value="22k">22K Gold</option>
          <option value="24k">24K Gold</option>
          <option value="18k">18K Gold</option>
        </select>
        <input
          type="number"
          step="0.01"
          min="1"
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          placeholder="Rate per gram (INR)"
          value={ratePerGram}
          onChange={(e) => setRatePerGram(e.target.value)}
          required
        />
        <input
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
          placeholder="Rate Source"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          required
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700"
        >
          Publish Verified Rate
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rates.map((r) => (
          <div key={r._id} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold uppercase text-amber-700">{r.purity} Verified Rate</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">₹{r.ratePerGram.toLocaleString('en-IN')} / g</div>
            <div className="text-sm text-slate-600 mt-1">1 Sovereign (8g): ₹{r.ratePerSovereign.toLocaleString('en-IN')}</div>
            <div className="text-xs text-slate-400 mt-2">{r.source} • {new Date(r.effectiveAt).toLocaleString()}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="text-lg font-semibold text-slate-900 mb-3">Gold Gift Records ({gifts.length})</h2>
        {gifts.length === 0 ? (
          <p className="text-sm text-slate-500">No gold gift entries recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {gifts.map((g) => (
              <div key={String(g._id)} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-slate-900">{String(g.itemName)}</span> — {String(g.donorName)} ({String(g.purity)})
                </div>
                <div className="text-slate-600">
                  {g.estimatedWeightGrams ? `Est: ${g.estimatedWeightGrams}g` : ''} {g.contributionAmount ? `• ₹${g.contributionAmount}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
