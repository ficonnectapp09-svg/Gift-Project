import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Gift, HeartHandshake, LayoutGrid, Plane, QrCode, Sparkles, Wallet } from 'lucide-react';
import { familyApi } from '../../services/familyApi';
import { extractErrorMessage } from '../../services/apiClient';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge } from '../../components/StateViews';
import { MoiCardsPage } from './MoiCardsPage';
import { MoiCollectionsPage } from './MoiCollectionsPage';
import { GiftsGoldHoneymoonPage } from './GiftsGoldHoneymoonPage';

export type GiftSectionKey =
  | 'overview'
  | 'moi-cards'
  | 'collections'
  | 'registry'
  | 'gold'
  | 'honeymoon'
  | 'lifetime-given'
  | 'lifetime-received'
  | 'relationships';

const SECTIONS: Array<{
  key: GiftSectionKey;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'moi-cards', label: 'Collection QR & Moi Cards', icon: QrCode },
  { key: 'collections', label: 'Money & Moi Collections', icon: Wallet },
  { key: 'registry', label: 'Gift Registry & Products', icon: Gift },
  { key: 'gold', label: 'Gold Gifts', icon: Sparkles },
  { key: 'honeymoon', label: 'Travel & Honeymoon Gifts', icon: Plane },
  { key: 'lifetime-given', label: 'Lifetime Gifts Given', icon: ArrowUpRight },
  { key: 'lifetime-received', label: 'Lifetime Gifts Received', icon: ArrowDownLeft },
  { key: 'relationships', label: 'Gift Relationships', icon: HeartHandshake },
];

export function FamilyGiftManagementPage({
  initialSection = 'overview',
}: {
  initialSection?: GiftSectionKey;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramSection = searchParams.get('section') as GiftSectionKey | null;
  const resolvedInitial =
    paramSection && SECTIONS.some((s) => s.key === paramSection) ? paramSection : initialSection;

  const [activeSection, setActiveSection] = useState<GiftSectionKey>(resolvedInitial);
  const [overview, setOverview] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overviewError, setOverviewError] = useState('');

  const [ltYear, setLtYear] = useState('');
  const [ltCategory, setLtCategory] = useState('all');
  const [ltSearch, setLtSearch] = useState('');
  const [ltLoading, setLtLoading] = useState(false);
  const [ltError, setLtError] = useState('');
  const [ltData, setLtData] = useState<any>(null);
  const [relData, setRelData] = useState<any[]>([]);

  useEffect(() => {
    const next =
      paramSection && SECTIONS.some((s) => s.key === paramSection) ? paramSection : initialSection;
    setActiveSection(next);
  }, [initialSection, paramSection]);

  const loadOverview = async () => {
    setLoadingOverview(true);
    setOverviewError('');
    try {
      const res = await familyApi.getDashboard();
      setOverview(res);
    } catch (err) {
      setOverviewError(extractErrorMessage(err));
    } finally {
      setLoadingOverview(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'overview') {
      void loadOverview();
      return;
    }
    if (activeSection === 'lifetime-given' || activeSection === 'lifetime-received' || activeSection === 'relationships') {
      setLtLoading(true);
      setLtError('');
      const params: Record<string, string> = {};
      if (ltYear.trim()) params.year = ltYear.trim();
      if (ltCategory !== 'all') params.category = ltCategory;
      if (ltSearch.trim() && activeSection === 'relationships') params.search = ltSearch.trim();

      const req =
        activeSection === 'lifetime-given'
          ? familyApi.getLifetimeGiftsGiven(params)
          : activeSection === 'lifetime-received'
            ? familyApi.getLifetimeGiftsReceived(params)
            : familyApi.getLifetimeRelationships(params);

      req
        .then((res) => {
          if (activeSection === 'relationships') {
            setRelData(Array.isArray(res) ? res : []);
          } else {
            setLtData(res);
          }
        })
        .catch((err) => setLtError(extractErrorMessage(err)))
        .finally(() => setLtLoading(false));
    }
  }, [activeSection, ltYear, ltCategory, ltSearch]);

  const handleSelectSection = (key: GiftSectionKey) => {
    setActiveSection(key);
    setSearchParams({ section: key }, { replace: true });
  };

  const moiStats = overview?.moiStats || {};
  const giftStats = overview?.giftStats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#780B2C]">
            GIFT MANAGEMENT
          </p>
          <h1 className="text-2xl font-bold text-[#17171C] dark:text-white">
            Gift, Moi &amp; Sponsorship Hub
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            Manage your active collection QR, Moi cards, monetary collections, gift registry, gold gifts, and travel sponsorships in one place.
          </p>
        </div>
      </div>

      {/* Internal Section Tabs */}
      <div className="bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 rounded-2xl p-2 flex flex-wrap gap-1.5">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const isActive = activeSection === sec.key;
          return (
            <button
              key={sec.key}
              type="button"
              onClick={() => handleSelectSection(sec.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                isActive
                  ? 'bg-[#780B2C] text-white shadow-sm'
                  : 'text-[#17171C]/80 dark:text-slate-300 hover:bg-[#FAF9F6] dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>

      {/* Section Content */}
      {activeSection === 'overview' && (
        <div className="space-y-5">
          {loadingOverview && !overview ? (
            <LoadingSkeleton rows={3} />
          ) : overviewError && !overview ? (
            <ErrorState message={overviewError} onRetry={loadOverview} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => handleSelectSection('collections')}
                  className="text-left rounded-2xl bg-[#E2F3EB] dark:bg-emerald-950/40 border border-[#E8E7E4] dark:border-slate-800 p-4 hover:shadow-sm transition"
                >
                  <Wallet className="w-5 h-5 text-[#075A46] dark:text-emerald-300 mb-1.5" />
                  <div className="text-xl sm:text-2xl font-bold text-[#17171C] dark:text-white">
                    {formatCurrency(moiStats.totalCollection)}
                  </div>
                  <div className="text-xs font-medium text-[#64748B] dark:text-slate-400">Total Moi Collected</div>
                  <div className="text-[11px] text-[#075A46] dark:text-emerald-300 mt-1 font-semibold">
                    Cash: {formatCurrency(moiStats.totalCashMoi)} · Digital: {formatCurrency(moiStats.totalDigitalMoi)}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSection('moi-cards')}
                  className="text-left rounded-2xl bg-[#F6E4E8] dark:bg-rose-950/40 border border-[#E8E7E4] dark:border-slate-800 p-4 hover:shadow-sm transition"
                >
                  <QrCode className="w-5 h-5 text-[#780B2C] dark:text-rose-300 mb-1.5" />
                  <div className="text-xl sm:text-2xl font-bold text-[#17171C] dark:text-white">
                    {formatNumber(moiStats.totalActiveCards || 0)}
                  </div>
                  <div className="text-xs font-medium text-[#64748B] dark:text-slate-400">Active Moi Cards</div>
                  <div className="text-[11px] text-[#780B2C] dark:text-rose-300 mt-1 font-semibold">
                    QR: {overview?.collectionQr?.qrCodeId || 'Active Collection QR'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSection('registry')}
                  className="text-left rounded-2xl bg-[#EEE9F6] dark:bg-indigo-950/40 border border-[#E8E7E4] dark:border-slate-800 p-4 hover:shadow-sm transition"
                >
                  <Gift className="w-5 h-5 text-[#5B21B6] dark:text-indigo-300 mb-1.5" />
                  <div className="text-xl sm:text-2xl font-bold text-[#17171C] dark:text-white">
                    {formatCurrency(giftStats.totalGiftContributions)}
                  </div>
                  <div className="text-xs font-medium text-[#64748B] dark:text-slate-400">Registry Gifts</div>
                  <div className="text-[11px] text-[#5B21B6] dark:text-indigo-300 mt-1 font-semibold">
                    Open Gift Registry →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSection('gold')}
                  className="text-left rounded-2xl bg-[#FAF1DC] dark:bg-amber-950/40 border border-[#E8E7E4] dark:border-slate-800 p-4 hover:shadow-sm transition"
                >
                  <Sparkles className="w-5 h-5 text-[#C9952A] dark:text-amber-300 mb-1.5" />
                  <div className="text-xl sm:text-2xl font-bold text-[#17171C] dark:text-white">
                    {formatNumber(giftStats.goldCount || 0)}
                  </div>
                  <div className="text-xs font-medium text-[#64748B] dark:text-slate-400">Gold Gifts</div>
                  <div className="text-[11px] text-[#9A6B11] dark:text-amber-300 mt-1 font-semibold">
                    View Gold Records →
                  </div>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {SECTIONS.filter((s) => s.key !== 'overview').map((sec) => {
                  const Icon = sec.icon;
                  return (
                    <div
                      key={sec.key}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#F6E4E8] text-[#780B2C] flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-[#17171C] dark:text-white">
                            {sec.label}
                          </h3>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            Manage and review authorized backend records for {sec.label.toLowerCase()}.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectSection(sec.key)}
                        className="w-full py-2 rounded-xl border border-[#780B2C] text-[#780B2C] hover:bg-[#FAF6ED] text-xs font-semibold transition"
                      >
                        Open {sec.label}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {activeSection === 'moi-cards' && <MoiCardsPage />}
      {activeSection === 'collections' && <MoiCollectionsPage />}
      {activeSection === 'registry' && <GiftsGoldHoneymoonPage mode="gifts" />}
      {activeSection === 'gold' && <GiftsGoldHoneymoonPage mode="gold" />}
      {activeSection === 'honeymoon' && <GiftsGoldHoneymoonPage mode="honeymoon" />}

      {(activeSection === 'lifetime-given' || activeSection === 'lifetime-received' || activeSection === 'relationships') && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center gap-3">
            <select
              value={ltCategory}
              onChange={(e) => setLtCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs font-semibold"
            >
              <option value="all">All Categories</option>
              <option value="cash">Money / Moi</option>
              <option value="digital">Digital Moi</option>
              <option value="gift">Gift Registry</option>
              <option value="gold">Gold Gift</option>
              <option value="travel">Travel / Honeymoon</option>
            </select>
            <input
              type="number"
              value={ltYear}
              onChange={(e) => setLtYear(e.target.value)}
              placeholder="Year (e.g. 2026)"
              className="w-36 px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
            />
            {activeSection === 'relationships' && (
              <input
                type="text"
                value={ltSearch}
                onChange={(e) => setLtSearch(e.target.value)}
                placeholder="Search verified person name..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E8E7E4] dark:border-slate-700 bg-transparent text-xs"
              />
            )}
          </div>

          {ltLoading ? (
            <LoadingSkeleton rows={4} />
          ) : ltError ? (
            <ErrorState message={ltError} onRetry={() => setLtCategory((c) => c)} />
          ) : activeSection === 'relationships' ? (
            relData.length === 0 ? (
              <EmptyState
                title="No verified gift relationships yet"
                description="Relationships appear automatically when verified Gift Project users exchange gifts."
              />
            ) : (
              <div className="space-y-3">
                {relData.map((rel) => (
                  <div
                    key={rel.personUserId}
                    className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#17171C] dark:text-white">{rel.personName}</h3>
                        <p className="text-xs text-[#64748B]">
                          {rel.eventCount} event(s) • {rel.givenCount} given • {rel.receivedCount} received
                        </p>
                      </div>
                      <div className="flex gap-3 text-xs font-bold">
                        <span className="px-3 py-1 rounded-xl bg-[#F6E4E8] text-[#780B2C]">
                          Given: {formatCurrency(rel.totalGivenMonetary)}
                        </span>
                        <span className="px-3 py-1 rounded-xl bg-[#E2F3EB] text-[#075A46]">
                          Received: {formatCurrency(rel.totalReceivedMonetary)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <>
              {ltData?.summary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-2xl bg-[#E2F3EB] border border-[#E8E7E4] p-4">
                    <p className="text-xs text-[#64748B]">Confirmed Monetary</p>
                    <p className="text-lg font-bold text-[#17171C]">{formatCurrency(ltData.summary.totalMonetary)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#F6E4E8] border border-[#E8E7E4] p-4">
                    <p className="text-xs text-[#64748B]">Confirmed Count</p>
                    <p className="text-lg font-bold text-[#17171C]">{formatNumber(ltData.summary.confirmedCount)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#FAF1DC] border border-[#E8E7E4] p-4">
                    <p className="text-xs text-[#64748B]">Non-Monetary Gifts</p>
                    <p className="text-lg font-bold text-[#17171C]">{formatNumber(ltData.summary.nonMonetaryCount)}</p>
                  </div>
                  <div className="rounded-2xl bg-[#EEE9F6] border border-[#E8E7E4] p-4">
                    <p className="text-xs text-[#64748B]">Pending / Failed</p>
                    <p className="text-lg font-bold text-[#17171C]">
                      {ltData.summary.pendingCount || 0} / {ltData.summary.failedOrRefundedCount || 0}
                    </p>
                  </div>
                </div>
              )}

              {(ltData?.items || []).length === 0 ? (
                <EmptyState
                  title="No lifetime records match your filters"
                  description="All verified historical contributions for your permanent User ID will appear here."
                />
              ) : (
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-[#E8E7E4] dark:border-slate-800 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E8E7E4] text-[#64748B]">
                        <th className="p-3">Person / Family</th>
                        <th className="p-3">Event &amp; Date</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Amount / Details</th>
                        <th className="p-3">Contribution Date</th>
                        <th className="p-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E7E4]">
                      {(ltData?.items || []).map((item: any) => (
                        <tr key={item._id}>
                          <td className="p-3 font-semibold">
                            <div>{item.counterpartyName || 'Member'}</div>
                            <div className="text-[11px] text-[#64748B] font-normal">{item.familyName || item.familySide}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium">{item.event?.eventName || 'Celebration'}</div>
                            <div className="text-[11px] text-[#64748B]">{formatDate(item.event?.weddingDate)}</div>
                          </td>
                          <td className="p-3 uppercase font-semibold text-[#780B2C]">{item.category}</td>
                          <td className="p-3 font-bold">
                            {item.isPhysicalGift
                              ? item.giftDetails || `${item.goldWeightGrams || ''}g Gift`
                              : formatCurrency(item.amount)}
                          </td>
                          <td className="p-3 text-[#64748B]">{formatDate(item.transactedAt)}</td>
                          <td className="p-3 text-right">
                            <StatusBadge status={item.refundStatus === 'refunded' ? 'refunded' : item.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
